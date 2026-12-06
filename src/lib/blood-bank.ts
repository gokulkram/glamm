import { prisma } from "@/lib/prisma";
import { grantBloodDonationBonusPoints } from "@/lib/points/bonus-rules";
import { notifySafely } from "@/lib/notifications";

async function nameOf(userId: string) {
  return (await prisma.user.findUnique({ where: { id: userId }, select: { name: true } }))?.name ?? "A member";
}

export { BLOOD_GROUPS, type BloodGroup } from "@/lib/blood-groups";

export type DonorResult = {
  userId: string;
  memberId: string;
  name: string;
  photoUrl: string | null;
  bloodGroup: string;
  city: string | null;
  mobile: string;
};

function normalize(value: string) {
  return value.trim().toLowerCase();
}

/**
 * Donors whose blood group matches exactly, sorted so a city match comes
 * first — a simple substring match, not real geolocation, which is
 * sufficient for "near the specified area" at this platform's scale.
 */
export async function findDonors(bloodGroup: string, location: string): Promise<DonorResult[]> {
  const donors = await prisma.user.findMany({
    where: {
      role: "MEMBER",
      status: "ACTIVE",
      profile: { availableToDonateBlood: true, bloodGroup: { equals: bloodGroup, mode: "insensitive" } },
    },
    select: { id: true, memberId: true, name: true, photoUrl: true, mobile: true, profile: { select: { bloodGroup: true, city: true } } },
  });

  const needle = normalize(location);
  const results = donors.map((d) => ({
    userId: d.id,
    memberId: d.memberId,
    name: d.name,
    photoUrl: d.photoUrl,
    bloodGroup: d.profile?.bloodGroup ?? "",
    city: d.profile?.city ?? null,
    mobile: d.mobile,
    locationMatch: !!needle && !!d.profile?.city && normalize(d.profile.city).includes(needle),
  }));

  results.sort((a, b) => Number(b.locationMatch) - Number(a.locationMatch));
  return results.map(({ locationMatch: _locationMatch, ...rest }) => rest);
}

/**
 * Public, privacy-safe version of findDonors — a count only, never names,
 * phone numbers, or photos. Anonymous visitors can see how many donors are
 * available before logging in; contact details stay behind login.
 */
export async function countDonors(bloodGroup: string, location: string): Promise<number> {
  return prisma.user.count({
    where: {
      role: "MEMBER",
      status: "ACTIVE",
      profile: {
        availableToDonateBlood: true,
        bloodGroup: { equals: bloodGroup, mode: "insensitive" },
        ...(location.trim() ? { city: { contains: location.trim(), mode: "insensitive" } } : {}),
      },
    },
  });
}

export async function setDonorAvailability(userId: string, available: boolean) {
  await prisma.memberProfile.update({ where: { userId }, data: { availableToDonateBlood: available } });
}

export async function createBloodRequest(requesterId: string, bloodGroup: string, location: string, notes: string | null) {
  return prisma.bloodRequest.create({
    data: { requesterId, bloodGroup, location, notes: notes || null },
  });
}

export async function getOpenBloodRequests(excludeRequesterId?: string) {
  return prisma.bloodRequest.findMany({
    where: { status: "OPEN", ...(excludeRequesterId ? { requesterId: { not: excludeRequesterId } } : {}) },
    include: { requester: { select: { id: true, memberId: true, name: true, photoUrl: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getMyBloodRequests(requesterId: string) {
  return prisma.bloodRequest.findMany({
    where: { requesterId },
    include: {
      responses: {
        include: { donor: { select: { id: true, memberId: true, name: true, photoUrl: true, mobile: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function respondToBloodRequest(donorId: string, requestId: string) {
  const request = await prisma.bloodRequest.findUnique({ where: { id: requestId } });
  if (!request || request.status !== "OPEN") throw new Error("This request is no longer open.");
  if (request.requesterId === donorId) throw new Error("You can't respond to your own request.");

  const existing = await prisma.bloodDonationResponse.findUnique({
    where: { requestId_donorId: { requestId, donorId } },
  });
  if (existing) throw new Error("You've already offered to help with this request.");

  const created = await prisma.bloodDonationResponse.create({ data: { requestId, donorId, status: "OFFERED" } });
  await notifySafely(
    request.requesterId,
    "Blood donor offered help",
    `${await nameOf(donorId)} offered to donate ${request.bloodGroup} blood for your request.`,
    "/dashboard/blood-bank/my-requests",
  );
  return created;
}

async function requireOwnResponse(requesterId: string, responseId: string) {
  const response = await prisma.bloodDonationResponse.findUnique({
    where: { id: responseId },
    include: { request: true },
  });
  if (!response || response.request.requesterId !== requesterId) {
    throw new Error("Response not found.");
  }
  return response;
}

export async function acceptDonorResponse(requesterId: string, responseId: string) {
  const response = await requireOwnResponse(requesterId, responseId);
  await prisma.bloodDonationResponse.update({
    where: { id: response.id },
    data: { status: "ACCEPTED", respondedAt: new Date() },
  });
  await notifySafely(
    response.donorId,
    "Blood donation offer accepted",
    `${await nameOf(requesterId)} accepted your offer to donate ${response.request.bloodGroup} blood. Please get in touch.`,
    `/dashboard/chat?with=${requesterId}`,
  );
}

/** Marks the donation complete and grants the donor's Bonus Points (reward-rule gated). */
export async function markDonationCompleted(requesterId: string, responseId: string) {
  const response = await requireOwnResponse(requesterId, responseId);

  await prisma.$transaction([
    prisma.bloodDonationResponse.update({
      where: { id: response.id },
      data: { status: "DONATED", respondedAt: new Date() },
    }),
    prisma.bloodRequest.update({ where: { id: response.requestId }, data: { status: "FULFILLED" } }),
  ]);

  await grantBloodDonationBonusPoints(response.donorId, response.id);
  await notifySafely(
    response.donorId,
    "Thank you for donating blood",
    `${await nameOf(requesterId)} marked your blood donation as completed. Thank you for helping save a life!`,
    "/dashboard/blood-bank",
  );
}
