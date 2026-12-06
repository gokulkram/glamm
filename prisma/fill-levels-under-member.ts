/**
 * Fills EVERY empty slot under a member down to a given relative level with
 * dummy members (name, age/date of birth, gender, city, avatar image, email).
 * Levels above the target depth are filled too, since a full level 4 needs a
 * full level 3 to hang from. Existing members are left where they are.
 *
 * Usage: npx tsx prisma/fill-levels-under-member.ts <memberId> [maxLevel=5]
 *
 * Dummies use the same tagging as seed-under-member.ts (memberId "SUB<id>NNNN",
 * email "sub.<id>.NNNN@example.com"), so they are removed with:
 *   npm run db:clear-under -- <memberId>
 */
import { prisma } from "@/lib/prisma";
import { saveMemberPhotoSvg } from "@/lib/public-storage";
import { generateInitialsAvatarSvg } from "@/lib/avatar-generator";

const MALE = ["Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Krishna", "Ishaan", "Rohan", "Kabir", "Dhruv", "Rahul", "Amit", "Vikram", "Suresh", "Deepak", "Manoj", "Karthik", "Senthil", "Murugan", "Ravi"];
const FEMALE = ["Ananya", "Diya", "Saanvi", "Aadhya", "Myra", "Anika", "Riya", "Kavya", "Priya", "Neha", "Pooja", "Sneha", "Lakshmi", "Meena", "Divya", "Keerthi"];
const LAST = ["Sharma", "Verma", "Gupta", "Mehta", "Patel", "Reddy", "Nair", "Iyer", "Rao", "Kumar", "Joshi", "Desai", "Pillai", "Subramaniam", "Raj", "Singh"];
const CITIES = ["Chennai", "Coimbatore", "Madurai", "Trichy", "Salem", "Bengaluru", "Hyderabad", "Kochi", "Mumbai", "Pune", "Delhi"];

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]!;

function randomDob() {
  const age = 20 + Math.floor(Math.random() * 41); // 20–60
  const d = new Date();
  d.setFullYear(d.getFullYear() - age, Math.floor(Math.random() * 12), 1 + Math.floor(Math.random() * 28));
  d.setHours(0, 0, 0, 0);
  return d;
}

async function main() {
  const tag = (process.argv[2] ?? "").trim().toUpperCase();
  const levelArg = (process.argv[3] ?? "5").trim();
  if (!tag) throw new Error("Usage: npx tsx prisma/fill-levels-under-member.ts <memberId> [maxLevel | level:count,level:count]");

  // Either "7" (fill levels 1–7 completely) or "8:100,9:100" (add up to N dummies at each listed level).
  let plan: { rel: number; limit: number }[];
  if (levelArg.includes(":")) {
    plan = levelArg.split(",").map((part) => {
      const [l, c] = part.split(":").map(Number);
      if (!Number.isInteger(l) || l! < 1 || l! > 10 || !Number.isInteger(c) || c! < 1) throw new Error(`Bad level:count "${part}".`);
      return { rel: l!, limit: c! };
    });
    plan.sort((a, b) => a.rel - b.rel);
  } else {
    const maxLevel = Number(levelArg);
    if (!Number.isInteger(maxLevel) || maxLevel < 1 || maxLevel > 7) throw new Error("maxLevel must be 1–7.");
    plan = Array.from({ length: maxLevel }, (_, i) => ({ rel: i + 1, limit: Infinity }));
  }

  const target = await prisma.user.findUnique({ where: { memberId: tag }, include: { treePlacement: true } });
  if (!target?.treePlacement) throw new Error(`${tag} not found or has no tree placement.`);
  const root = target.treePlacement;

  // Continue numbering after any earlier dummies for this member.
  const existing = await prisma.user.count({ where: { email: { contains: `sub.${tag.toLowerCase()}.` } } });
  let n = existing;
  let created = 0;

  for (const { rel, limit } of plan) {
    let createdThisLevel = 0;
    const parents =
      rel === 1
        ? [root]
        : await prisma.treePlacement.findMany({
            where: { path: { startsWith: root.path + "." }, level: root.level + rel - 1 },
            orderBy: [{ path: "asc" }],
          });

    for (const parent of parents) {
      if (createdThisLevel >= limit) break;
      const taken = new Set(
        (await prisma.treePlacement.findMany({ where: { parentId: parent.id }, select: { position: true } })).map((c) => c.position),
      );
      for (const position of [1, 2, 3]) {
        if (taken.has(position)) continue;
        if (createdThisLevel >= limit) break;
        n++;
        const num = String(n).padStart(4, "0");
        const female = Math.random() < 0.5;
        const name = `${pick(female ? FEMALE : MALE)} ${pick(LAST)}`;
        const memberId = `SUB${tag}${num}`;
        const email = `sub.${tag.toLowerCase()}.${num}@example.com`;
        // Always 10 digits: "7"+5 tag digits+4-digit n, or past 9,999 "6"+4 tag digits+5-digit n
        // (different leading digit, so the two forms never collide).
        const tagDigits = tag.replace(/\D/g, "");
        const mobile =
          n < 10000
            ? `7${tagDigits.slice(-5).padStart(5, "0")}${num}`
            : `6${tagDigits.slice(-4).padStart(4, "0")}${String(n).padStart(5, "0")}`;
        const photoUrl = await saveMemberPhotoSvg(`${memberId.toLowerCase()}.svg`, generateInitialsAvatarSvg(name, memberId));

        await prisma.$transaction(async (tx) => {
          const user = await tx.user.create({
            data: {
              memberId,
              name,
              email,
              mobile,
              passwordHash: "$2a$12$sampleDemoDataNotARealHashxxxxxxxxxxxxxxxxxxxxxxxxxxx",
              photoUrl,
              role: "MEMBER",
              status: "ACTIVE",
              consentAcceptedAt: new Date(),
              profile: {
                create: { referralCode: memberId, dateOfBirth: randomDob(), gender: female ? "FEMALE" : "MALE", city: pick(CITIES) },
              },
              registrations: { create: { method: "REFERRAL_ENTRY", status: "ACTIVE", sponsorId: parent.userId } },
            },
          });
          await tx.referralRelationship.create({ data: { referrerId: parent.userId, refereeId: user.id } });
          const id = crypto.randomUUID();
          await tx.treePlacement.create({
            data: { id, userId: user.id, parentId: parent.id, level: parent.level + 1, position, path: `${parent.path}.${id}` },
          });
        });
        created++;
        createdThisLevel++;
      }
    }
    console.log(`Level ${rel}: added ${createdThisLevel}${limit === Infinity ? " (level now full)" : ` of ${limit} requested`}`);
  }

  console.log(`\nDone. Created ${created} dummy members under ${tag}.`);
  console.log(`Remove them later with: npm run db:clear-under -- ${tag}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
