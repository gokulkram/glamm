import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { placeAsNewRoot } from "@/lib/tree/placement";
import { saveMemberPhotoSvg } from "@/lib/public-storage";
import { generateInitialsAvatarSvg } from "@/lib/avatar-generator";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD before running the seed script.",
    );
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      memberId: "ADMIN0001",
      name: "Super Admin",
      email: adminEmail,
      mobile: "0000000000",
      passwordHash,
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      consentAcceptedAt: new Date(),
    },
  });

  // Reward rules are seeded disabled. Do not flip isEnabled without
  // documented legal sign-off on the compensation plan.
  await prisma.rewardRule.upsert({
    where: { code: "SILVER_LEVEL_COMPLETION" },
    update: {},
    create: {
      code: "SILVER_LEVEL_COMPLETION",
      name: "Silver Point per completed position, levels 2-10",
      description:
        "Draft rule: one Silver Point per qualifying completed tree position at levels 2-10. Not active.",
      isEnabled: false,
      config: { levels: [2, 3, 4, 5, 6, 7, 8, 9, 10], pointsPerPosition: 1 },
    },
  });

  await prisma.rewardRule.upsert({
    where: { code: "SILVER_DIRECT_REGISTRATION" },
    update: {},
    create: {
      code: "SILVER_DIRECT_REGISTRATION",
      name: "Silver Point per direct registration, + bonus on completing your 3 slots",
      description:
        "Draft rule: 1 Silver Point every time a new registration fills one of your own 3 direct slots. When your 3rd direct slot fills, also award a 3-point completion bonus and a 1-star position. Not active — entries still need admin approval even once enabled.",
      isEnabled: false,
      config: { pointsPerDirectRegistration: 1, completionBonusPoints: 3, completionStars: 1 },
    },
  });

  await prisma.rewardRule.upsert({
    where: { code: "GOLDEN_ROW_COMPLETION" },
    update: {},
    create: {
      code: "GOLDEN_ROW_COMPLETION",
      name: "Golden Point per 3 registrations in row 9 below your entry",
      description:
        "Draft rule: row 9 below your entry holds 19,683 positions (3^9), grouped into 6,561 sets of 3 (one set per row-8 parent). Every time one of those sets of 3 is completed, award 1 Golden Point to the entry 9 rows above it. Nominally linked to a ₹100 value. Not active and not wired to any payout.",
      isEnabled: false,
      config: { row: 9, positionsPerPoint: 3, nominalAmountInr: 100 },
    },
  });

  await prisma.rewardRule.upsert({
    where: { code: "SILVER_NINE_TIER_JOURNEY" },
    update: {},
    create: {
      code: "SILVER_NINE_TIER_JOURNEY",
      name: "Silver Point per post, 50-day journey, 9-tier structure",
      description:
        "Draft rule: a 50-day journey starting from your own registration date. Every new registration ('post') within your 9-tier group structure (up to 19,683 potential slots) earns 1 Silver Point for you, as long as it happens before your own 50-day journey ends. Reward levels/prizes based on accumulated points are not yet defined. Not active.",
      isEnabled: false,
      config: { journeyDays: 50, maxTierDepth: 9, pointsPerRegistration: 1 },
    },
  });

  await prisma.rewardRule.upsert({
    where: { code: "BONUS_BANK_DETAILS_COMPLETE" },
    update: {},
    create: {
      code: "BONUS_BANK_DETAILS_COMPLETE",
      name: "Bonus Points for completing bank details",
      description:
        "Draft rule: one-time 5 Bonus Points the first time a member fills in all 5 bank detail fields on their profile (account holder name, bank name, account number, IFSC, branch). Never fires again for the same member. Not active.",
      isEnabled: false,
      config: { points: 5 },
    },
  });

  await prisma.rewardRule.upsert({
    where: { code: "BONUS_ONLINE_PAYMENT" },
    update: {},
    create: {
      code: "BONUS_ONLINE_PAYMENT",
      name: "Bonus Points for an online product-purchase payment",
      description:
        "Draft rule: 3 Bonus Points every time a member completes an online payment (UPI/GPay etc. via Razorpay) for a product-purchase order on the site. Not active.",
      isEnabled: false,
      config: { points: 3 },
    },
  });

  await prisma.rewardRule.upsert({
    where: { code: "BONUS_REGISTRATION_PAYMENT" },
    update: {},
    create: {
      code: "BONUS_REGISTRATION_PAYMENT",
      name: "Bonus Points for paying a registration order",
      description:
        "Draft rule: 3 Bonus Points to a member's own account once their registration order (Direct, Referral, Re-Registration, or a customer they registered) is marked PAID. Always credits the order's own owner — never a phone-number lookup. Not active.",
      isEnabled: false,
      config: { points: 3 },
    },
  });

  await prisma.rewardRule.upsert({
    where: { code: "BONUS_NINE_TIER_JOURNEY" },
    update: {},
    create: {
      code: "BONUS_NINE_TIER_JOURNEY",
      name: "Bonus Point per post, 50-day journey, 9-tier structure",
      description:
        "Draft rule: the Bonus Points twin of SILVER_NINE_TIER_JOURNEY, toggled independently. A 50-day journey starting from your own registration date. Every new registration ('post') within your 9-tier group structure (up to 19,683 potential slots) earns 1 Bonus Point for you, as long as it happens before your own 50-day journey ends. Not active.",
      isEnabled: false,
      config: { journeyDays: 50, maxTierDepth: 9, pointsPerRegistration: 1 },
    },
  });

  await prisma.rewardRule.upsert({
    where: { code: "BONUS_BLOOD_DONATION" },
    update: {},
    create: {
      code: "BONUS_BLOOD_DONATION",
      name: "Bonus Points for a completed blood donation",
      description:
        "Draft rule: 5 Bonus Points to a donor once the requesting member marks their blood donation as completed via Blood Bank. Not active.",
      isEnabled: false,
      config: { points: 5 },
    },
  });

  await prisma.rewardRule.upsert({
    where: { code: "BONUS_BLOOD_DONOR_OPT_IN" },
    update: {},
    create: {
      code: "BONUS_BLOOD_DONOR_OPT_IN",
      name: "Bonus Points for opting in as a blood donor",
      description:
        "Draft rule: one-time 5 Bonus Points the first time a member marks themselves as available to donate blood — whether at registration or later from the Blood Bank page. Not active.",
      isEnabled: false,
      config: { points: 5 },
    },
  });

  await prisma.appSetting.upsert({
    where: { key: "registration_order_amount_inr" },
    update: {},
    create: { key: "registration_order_amount_inr", value: 300 },
  });

  await prisma.appSetting.upsert({
    where: { key: "max_direct_placements_per_member" },
    update: {},
    create: { key: "max_direct_placements_per_member", value: 3 },
  });

  await prisma.appSetting.upsert({
    where: { key: "max_tree_levels" },
    update: {},
    create: { key: "max_tree_levels", value: 10 },
  });

  const categories: Array<{ name: string; slug: string; description: string }> = [
    { name: "E-books", slug: "ebooks", description: "Fiction, non-fiction and reference titles." },
    { name: "Educational PDFs", slug: "educational-pdfs", description: "Study guides, notes and exam prep." },
    { name: "Software & Digital Tools", slug: "software-tools", description: "Utilities, templates and scripts." },
    { name: "Business Templates", slug: "business-templates", description: "Plans, trackers and presentation decks." },
    { name: "Training Materials", slug: "training-materials", description: "Courses and skill-building guides." },
    { name: "Guides & Documents", slug: "guides-documents", description: "How-to manuals and reference documents." },
    { name: "Other Digital Products", slug: "other", description: "Anything downloadable that doesn't fit above." },
  ];

  for (const category of categories) {
    await prisma.productCategory.upsert({
      where: { slug: category.slug },
      update: {},
      create: category,
    });
  }

  // --- Quick demo login accounts -------------------------------------
  // Trivial passwords, by explicit request, purely for local demo/testing
  // convenience. These are SEPARATE from the real admin account above and
  // must never exist in a real deployment — see README "Known limitations"
  // for how to remove them before going live.
  console.warn(
    "\n⚠ Seeding demo accounts with weak passwords (admin/123, member/123) for local demo use only.\n" +
      "  Remove them before any real/public deployment — see README.\n",
  );

  const demoAdminPhotoUrl = await saveMemberPhotoSvg(
    "demoadmin01.svg",
    generateInitialsAvatarSvg("Demo Admin", "DEMOADMIN01"),
  );
  const demoAdminPasswordHash = await bcrypt.hash("123", 12);
  await prisma.user.upsert({
    where: { username: "admin" },
    update: { passwordHash: demoAdminPasswordHash },
    create: {
      memberId: "DEMOADMIN01",
      name: "Demo Admin",
      email: "admin-demo@example.local",
      username: "admin",
      mobile: "0000000001",
      passwordHash: demoAdminPasswordHash,
      photoUrl: demoAdminPhotoUrl,
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      consentAcceptedAt: new Date(),
    },
  });

  const demoMemberPhotoUrl = await saveMemberPhotoSvg(
    "demomember01.svg",
    generateInitialsAvatarSvg("Demo Member", "DEMOMEMBER01"),
  );
  const demoMemberPasswordHash = await bcrypt.hash("123", 12);
  const demoMember = await prisma.user.upsert({
    where: { username: "member" },
    update: { passwordHash: demoMemberPasswordHash },
    create: {
      memberId: "DEMOMEMBER01",
      name: "Demo Member",
      email: "member-demo@example.local",
      username: "member",
      mobile: "0000000002",
      passwordHash: demoMemberPasswordHash,
      photoUrl: demoMemberPhotoUrl,
      role: "MEMBER",
      status: "ACTIVE",
      consentAcceptedAt: new Date(),
      profile: { create: { referralCode: "DEMOMEMBER01" } },
      registrations: { create: { method: "DIRECT_ENTRY", status: "ACTIVE" } },
    },
  });

  const existingPlacement = await prisma.treePlacement.findUnique({
    where: { userId: demoMember.id },
  });
  if (!existingPlacement) {
    await placeAsNewRoot(demoMember.id);
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
