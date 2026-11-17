/**
 * Adds N sample members (with sample photos) into the tree directly under a
 * given existing member's subtree, using the same spillover placement logic
 * as a real referral (fills that member's 3 direct slots, then spills onto
 * their children, breadth-first, exactly like `placeUnderSponsor`).
 *
 * Usage: npm run db:seed-under -- <memberId> [count]
 *   e.g. npm run db:seed-under -- DPH619198 50
 *
 * Everything this script creates is tagged and identifiable:
 *   - memberId starts with "SUB" followed by the target member's ID
 *   - email contains "sub.<targetMemberId>."
 * Remove it with: npm run db:clear-under -- <memberId>
 */
import { prisma } from "@/lib/prisma";
import { placeUnderSponsor } from "@/lib/tree/placement";
import { saveMemberPhotoSvg, deleteMemberPhoto } from "@/lib/public-storage";
import { generateInitialsAvatarSvg } from "@/lib/avatar-generator";

const FIRST_NAMES = [
  "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Krishna",
  "Ishaan", "Rohan", "Kabir", "Dhruv", "Ananya", "Diya", "Saanvi", "Aadhya",
  "Myra", "Anika", "Riya", "Kavya", "Priya", "Neha", "Pooja", "Sneha",
  "Rahul", "Amit", "Vikram", "Suresh", "Deepak", "Manoj",
];
const LAST_NAMES = [
  "Sharma", "Verma", "Gupta", "Mehta", "Patel", "Reddy", "Nair", "Iyer",
  "Rao", "Choudhary", "Kapoor", "Malhotra", "Singh", "Kumar", "Joshi", "Desai",
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function randomName() {
  return `${randomItem(FIRST_NAMES)} ${randomItem(LAST_NAMES)}`;
}

function weightedStatus(): "ACTIVE" | "PENDING" | "SUSPENDED" {
  const r = Math.random();
  if (r < 0.7) return "ACTIVE";
  if (r < 0.9) return "PENDING";
  return "SUSPENDED";
}

async function main() {
  const targetMemberId = process.argv[2];
  const count = Number(process.argv[3] ?? 50);

  if (!targetMemberId) {
    throw new Error("Usage: npm run db:seed-under -- <memberId> [count]");
  }
  if (!Number.isInteger(count) || count < 1 || count > 500) {
    throw new Error("count must be an integer between 1 and 500.");
  }

  const target = await prisma.user.findUnique({
    where: { memberId: targetMemberId.trim().toUpperCase() },
    include: { treePlacement: true },
  });
  if (!target) throw new Error(`No user found with Member ID ${targetMemberId}.`);
  if (!target.treePlacement) throw new Error(`${targetMemberId} has no tree placement yet.`);

  const tag = targetMemberId.trim().toUpperCase();
  console.log(`Clearing any previously generated sample members under ${tag}...`);
  await clearPrevious(tag);

  console.log(`Creating ${count} sample members under ${tag}...`);

  let placed = 0;
  for (let i = 1; i <= count; i++) {
    const name = randomName();
    const memberId = `SUB${tag}${String(i).padStart(4, "0")}`;
    const email = `sub.${tag.toLowerCase()}.${String(i).padStart(4, "0")}@example.com`;
    const mobile = `91${String(i).padStart(8, "0")}`;
    const status = weightedStatus();

    const photoUrl = await saveMemberPhotoSvg(
      `${memberId.toLowerCase()}.svg`,
      generateInitialsAvatarSvg(name, memberId),
    );

    const user = await prisma.user.create({
      data: {
        memberId,
        name,
        email,
        mobile,
        passwordHash: "$2a$12$sampleDemoDataNotARealHashxxxxxxxxxxxxxxxxxxxxxxxxxxx",
        photoUrl,
        role: "MEMBER",
        status,
        consentAcceptedAt: new Date(),
        profile: { create: { referralCode: memberId } },
        registrations: {
          create: {
            method: "REFERRAL_ENTRY",
            status: status === "PENDING" ? "PENDING" : "ACTIVE",
            sponsorId: target.id,
          },
        },
      },
    });

    await prisma.referralRelationship.create({
      data: { referrerId: target.id, refereeId: user.id },
    });

    await placeUnderSponsor(user.id, target.id);
    placed += 1;
  }

  console.log(`\nDone. Placed ${placed} sample members under ${tag}'s subtree.`);
  console.log(`View: /admin/tree (enter ${tag} as root) or /dashboard/tree if you are ${tag}.`);
  console.log(`Remove this batch later with: npm run db:clear-under -- ${tag}`);
}

async function clearPrevious(tag: string) {
  const emailFilter = `sub.${tag.toLowerCase()}.`;
  const previousUsers = await prisma.user.findMany({
    where: { email: { contains: emailFilter } },
    select: { photoUrl: true },
  });
  for (const u of previousUsers) await deleteMemberPhoto(u.photoUrl);

  await prisma.referralRelationship.deleteMany({ where: { referee: { email: { contains: emailFilter } } } });
  await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: emailFilter } } } });
  await prisma.registration.deleteMany({ where: { user: { email: { contains: emailFilter } } } });
  await prisma.memberProfile.deleteMany({ where: { user: { email: { contains: emailFilter } } } });
  await prisma.user.deleteMany({ where: { email: { contains: emailFilter } } });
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
