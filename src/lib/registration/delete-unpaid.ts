import { prisma } from "@/lib/prisma";

/**
 * Permanently removes an account whose registration was never paid, together
 * with everything that hangs off it, in one transaction (all or nothing).
 *
 * Refused — with a reason — when removing it would damage anyone else's data:
 * a paid order, members registered/placed under them, someone they referred,
 * money records, or upline points from their registration that are already
 * approved. Points still PENDING that their registration gave to uplines are
 * removed with it, since that registration never completed.
 */
export async function deleteUnpaidRegistrationAccount(
  userId: string,
): Promise<{ ok: true; memberId: string; photoUrls: (string | null)[] } | { ok: false; error: string }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      orders: { select: { id: true, status: true } },
      treePlacement: { select: { id: true, _count: { select: { children: true } } } },
      reEntryPlacements: { select: { id: true, _count: { select: { children: true } } } },
    },
  });
  if (!user) return { ok: false, error: "Member not found." };
  if (user.role === "SUPER_ADMIN") return { ok: false, error: "Admin accounts can't be deleted here." };
  if (user.orders.some((o) => o.status === "PAID" || o.status === "REFUNDED")) {
    return { ok: false, error: "This member has a paid order, so the account can't be deleted. Deactivate it instead." };
  }
  if ((user.treePlacement?._count.children ?? 0) > 0 || user.reEntryPlacements.some((p) => p._count.children > 0)) {
    return { ok: false, error: "Other members are placed under this member, so it can't be deleted. Deactivate it instead." };
  }

  const [referred, sponsored, money] = await Promise.all([
    prisma.referralRelationship.count({ where: { referrerId: userId } }),
    prisma.registration.count({ where: { sponsorId: userId, userId: { not: userId } } }),
    Promise.all([
      prisma.withdrawalRequest.count({ where: { userId } }),
      prisma.memberPayment.count({ where: { userId } }),
      prisma.benefitPayout.count({ where: { userId } }),
    ]).then((c) => c.reduce((a, b) => a + b, 0)),
  ]);
  if (referred || sponsored) {
    return { ok: false, error: "This member has registered or referred other members, so it can't be deleted. Deactivate it instead." };
  }
  if (money) return { ok: false, error: "This member has payment or withdrawal records, so it can't be deleted. Deactivate it instead." };

  const orderIds = user.orders.map((o) => o.id);
  const placementIds = [user.treePlacement?.id, ...user.reEntryPlacements.map((p) => p.id)].filter((x): x is string => !!x);
  // Points that exist because of this registration: their own, and uplines' points sourced from their placement/orders.
  const sourceIds = [userId, ...orderIds, ...placementIds];
  const pointsWhere = { OR: [{ userId }, { sourceId: { in: sourceIds } }] };

  const approvedFromIt = (
    await Promise.all([
      prisma.silverPointLedger.count({ where: { sourceId: { in: sourceIds }, userId: { not: userId }, status: "APPROVED" } }),
      prisma.goldenPointLedger.count({ where: { sourceId: { in: sourceIds }, userId: { not: userId }, status: "APPROVED" } }),
      prisma.bonusPointLedger.count({ where: { sourceId: { in: sourceIds }, userId: { not: userId }, status: "APPROVED" } }),
    ])
  ).reduce((a, b) => a + b, 0);
  if (approvedFromIt) {
    return {
      ok: false,
      error: "Upline members already have approved points from this registration, so it can't be deleted. Deactivate it instead.",
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Points
      await tx.silverPointLedger.deleteMany({ where: pointsWhere });
      await tx.goldenPointLedger.deleteMany({ where: pointsWhere });
      await tx.bonusPointLedger.deleteMany({ where: pointsWhere });
      await tx.journeySnapshot.deleteMany({ where: { userId } });

      // Chat & friends
      const ownMessages = (await tx.message.findMany({ where: { OR: [{ senderId: userId }, { receiverId: userId }] }, select: { id: true } })).map(
        (m) => m.id,
      );
      await tx.message.updateMany({ where: { replyToId: { in: ownMessages } }, data: { replyToId: null } });
      await tx.messageReaction.deleteMany({ where: { OR: [{ userId }, { messageId: { in: ownMessages } }] } });
      await tx.starredMessage.deleteMany({ where: { OR: [{ userId }, { messageId: { in: ownMessages } }] } });
      await tx.message.deleteMany({ where: { id: { in: ownMessages } } });
      await tx.blockedUser.deleteMany({ where: { OR: [{ blockerId: userId }, { blockedId: userId }] } });
      await tx.archivedConversation.deleteMany({ where: { userId } });
      await tx.friendRequest.deleteMany({ where: { OR: [{ senderId: userId }, { receiverId: userId }] } });
      await tx.friendListMember.deleteMany({ where: { memberId: userId } });
      await tx.friendList.deleteMany({ where: { ownerId: userId } });

      // Support, blood bank, documents, misc
      const tickets = (await tx.supportTicket.findMany({ where: { userId }, select: { id: true } })).map((t) => t.id);
      await tx.ticketResponse.deleteMany({ where: { ticketId: { in: tickets } } });
      await tx.supportTicket.deleteMany({ where: { id: { in: tickets } } });
      await tx.bloodDonationResponse.deleteMany({ where: { donorId: userId } });
      await tx.bloodRequest.deleteMany({ where: { requesterId: userId } });
      await tx.memberDocument.deleteMany({ where: { userId } });
      await tx.bankAccountDetail.deleteMany({ where: { userId } });
      await tx.withdrawalOtp.deleteMany({ where: { userId } });
      await tx.notification.deleteMany({ where: { userId } });
      await tx.loginEvent.deleteMany({ where: { userId } });
      await tx.downloadLog.deleteMany({ where: { userId } });
      await tx.downloadEntitlement.deleteMany({ where: { userId } });

      // Registrations and orders
      await tx.registration.updateMany({ where: { userId }, data: { parentRegistrationId: null } });
      await tx.registration.deleteMany({ where: { userId } });
      await tx.reEntryPlacement.deleteMany({ where: { userId } });
      const payments = (await tx.payment.findMany({ where: { orderId: { in: orderIds } }, select: { id: true } })).map((p) => p.id);
      await tx.paymentWebhook.deleteMany({ where: { paymentId: { in: payments } } });
      await tx.payment.deleteMany({ where: { id: { in: payments } } });
      await tx.invoice.deleteMany({ where: { orderId: { in: orderIds } } });
      await tx.orderItem.deleteMany({ where: { orderId: { in: orderIds } } });
      await tx.refund.deleteMany({ where: { orderId: { in: orderIds } } });
      await tx.order.deleteMany({ where: { id: { in: orderIds } } });

      // Network position and the account itself
      await tx.referralRelationship.deleteMany({ where: { refereeId: userId } });
      await tx.treePlacement.deleteMany({ where: { userId } });
      await tx.memberProfile.deleteMany({ where: { userId } });
      await tx.user.delete({ where: { id: userId } });
    });
  } catch {
    // Something else still points at this account — nothing was deleted (the transaction rolled back).
    return { ok: false, error: "This member has other linked records, so it can't be deleted. Deactivate it instead." };
  }

  return { ok: true, memberId: user.memberId, photoUrls: [user.photoUrl, user.pendingPhotoUrl] };
}
