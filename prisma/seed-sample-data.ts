/**
 * Generates ~50 sample members (with real tree placements, referrals, and
 * orders) plus a handful of sample products, purely so /dashboard/tree,
 * /admin/tree, and /admin/reports have something meaningful to show.
 *
 * Everything this script creates is tagged and identifiable:
 *   - memberId starts with "DEMO"
 *   - email ends with "@example.com" under the "demo." prefix
 *   - product slugs start with "demo-"
 * Run `npm run db:clear-sample` to remove all of it again.
 *
 * This is local sample data for viewing the UI, not a simulated payment —
 * no Razorpay API is called, and the gateway ids below are obviously fake
 * ("order_demo_...", "pay_demo_...").
 */
import { prisma } from "@/lib/prisma";
import { placeAsNewRoot, placeUnderSponsor } from "@/lib/tree/placement";
import { savePrivateFile, generateStorageKey } from "@/lib/storage";
import { saveMemberPhotoSvg, deleteMemberPhoto } from "@/lib/public-storage";
import { generateInitialsAvatarSvg } from "@/lib/avatar-generator";

const MEMBER_COUNT = 50;
const ROOT_COUNT = 4;
const ORDER_AMOUNT = 300;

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

const CATEGORY_PRODUCTS: Array<{ name: string; slug: string; format: string; price: number; cover: string }> = [
  { name: "Personal Finance Basics (Sample)", slug: "demo-personal-finance-basics", format: "PDF", price: 149, cover: "finance-basics.svg" },
  { name: "Excel for Beginners (Sample)", slug: "demo-excel-for-beginners", format: "PDF", price: 99, cover: "excel-beginners.svg" },
  { name: "Resume Templates Pack (Sample)", slug: "demo-resume-templates-pack", format: "ZIP", price: 199, cover: "resume-templates.svg" },
  { name: "Spoken English Guide (Sample)", slug: "demo-spoken-english-guide", format: "PDF", price: 129, cover: "spoken-english.svg" },
  { name: "Social Media Marketing 101 (Sample)", slug: "demo-social-media-marketing-101", format: "PDF", price: 179, cover: "social-media-marketing.svg" },
  { name: "Business Plan Toolkit (Sample)", slug: "demo-business-plan-toolkit", format: "ZIP", price: 249, cover: "business-plan-toolkit.svg" },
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

/** Random date within the last `maxDaysAgo` days, biased toward the last 7. */
function randomRecentDate(maxDaysAgo: number) {
  const daysAgo = Math.random() < 0.35 ? Math.random() * 7 : Math.random() * maxDaysAgo;
  const date = new Date();
  date.setTime(date.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  return date;
}

async function clearPreviousSampleData() {
  const previousUsers = await prisma.user.findMany({
    where: { memberId: { startsWith: "DEMO0" } },
    select: { photoUrl: true },
  });
  for (const u of previousUsers) await deleteMemberPhoto(u.photoUrl);

  await prisma.downloadEntitlement.deleteMany({ where: { user: { email: { contains: "demo." } } } });
  await prisma.invoice.deleteMany({ where: { order: { user: { email: { contains: "demo." } } } } });
  await prisma.payment.deleteMany({ where: { order: { user: { email: { contains: "demo." } } } } });
  await prisma.order.deleteMany({ where: { user: { email: { contains: "demo." } } } });
  await prisma.referralRelationship.deleteMany({ where: { referee: { email: { contains: "demo." } } } });
  await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: "demo." } } } });
  await prisma.registration.deleteMany({ where: { user: { email: { contains: "demo." } } } });
  await prisma.memberProfile.deleteMany({ where: { user: { email: { contains: "demo." } } } });
  await prisma.user.deleteMany({ where: { memberId: { startsWith: "DEMO0" } } });

  await prisma.downloadEntitlement.deleteMany({ where: { product: { slug: { startsWith: "demo-" } } } });
  await prisma.productFile.deleteMany({ where: { product: { slug: { startsWith: "demo-" } } } });
  await prisma.product.deleteMany({ where: { slug: { startsWith: "demo-" } } });
}

async function createSampleProducts() {
  const categories = await prisma.productCategory.findMany();
  if (categories.length === 0) {
    throw new Error("No product categories found — run `npm run db:seed` first.");
  }

  const products = [];
  for (const spec of CATEGORY_PRODUCTS) {
    const storageKey = generateStorageKey(`${spec.slug}.txt`);
    const content = `This is a sample/demo file for "${spec.name}". Not a real product.`;
    await savePrivateFile(storageKey, Buffer.from(content));

    const product = await prisma.product.create({
      data: {
        name: spec.name,
        slug: spec.slug,
        categoryId: randomItem(categories).id,
        description: `Sample demo product used to populate the gallery and reports. Not a real file.`,
        price: spec.price,
        fileFormat: spec.format,
        fileSizeBytes: Buffer.byteLength(content),
        coverImageUrl: `/sample-covers/${spec.cover}`,
        isPublished: true,
        files: {
          create: {
            storageKey,
            originalFileName: `${spec.slug}.txt`,
            mimeType: "text/plain",
            sizeBytes: Buffer.byteLength(content),
          },
        },
      },
    });
    products.push(product);
  }
  return products;
}

async function main() {
  console.log("Clearing any previously generated sample data...");
  await clearPreviousSampleData();

  console.log("Creating sample products...");
  const products = await createSampleProducts();

  console.log(`Creating ${MEMBER_COUNT} sample members with tree placement + orders...`);

  type CreatedMember = { id: string; status: "ACTIVE" | "PENDING" | "SUSPENDED" };
  const created: CreatedMember[] = [];
  let orderIndex = 0;
  let entitlementsAssigned = 0;
  const MAX_ENTITLEMENTS = 20;

  for (let i = 1; i <= MEMBER_COUNT; i++) {
    const isRoot = i <= ROOT_COUNT;
    const status: CreatedMember["status"] = isRoot ? "ACTIVE" : weightedStatus();
    const name = randomName();
    const memberId = `DEMO${String(i).padStart(6, "0")}`;
    const email = `demo.member${String(i).padStart(3, "0")}@example.com`;
    const mobile = `90${String(i).padStart(8, "0")}`;

    const eligibleSponsors = created.filter((c) => c.status === "ACTIVE");
    const sponsor = !isRoot && eligibleSponsors.length > 0 ? randomItem(eligibleSponsors) : null;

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
      },
    });

    const registration = await prisma.registration.create({
      data: {
        userId: user.id,
        method: sponsor ? "REFERRAL_ENTRY" : "DIRECT_ENTRY",
        status: status === "PENDING" ? "PENDING" : "ACTIVE",
        sponsorId: sponsor?.id,
      },
    });

    if (sponsor) {
      await prisma.referralRelationship.create({
        data: { referrerId: sponsor.id, refereeId: user.id },
      });
      await placeUnderSponsor(user.id, sponsor.id);
    } else {
      await placeAsNewRoot(user.id);
    }

    orderIndex += 1;
    const orderNumber = `ORD-DEMO-${String(orderIndex).padStart(4, "0")}`;
    const orderStatus = status === "PENDING" ? "CREATED" : "PAID";
    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId: user.id,
        amount: ORDER_AMOUNT,
        purpose: sponsor ? "REGISTRATION_REFERRAL" : "REGISTRATION_DIRECT",
        status: orderStatus,
        createdAt: randomRecentDate(30),
        registration: { connect: { id: registration.id } },
      },
    });

    if (orderStatus === "PAID") {
      await prisma.payment.create({
        data: {
          orderId: order.id,
          gatewayOrderId: `order_demo_${orderIndex}`,
          gatewayPaymentId: `pay_demo_${orderIndex}`,
          status: "PAID",
          amount: ORDER_AMOUNT,
          idempotencyKey: `idem_demo_${orderIndex}`,
        },
      });
      await prisma.invoice.create({
        data: { orderId: order.id, invoiceNumber: `INV-${orderNumber}` },
      });

      if (entitlementsAssigned < MAX_ENTITLEMENTS && Math.random() < 0.5) {
        const product = randomItem(products);
        await prisma.downloadEntitlement.create({
          data: {
            userId: user.id,
            orderId: order.id,
            productId: product.id,
            maxDownloads: 1,
            downloadsUsed: Math.random() < 0.5 ? 1 : 0,
          },
        });
        entitlementsAssigned += 1;
      }
    }

    created.push({ id: user.id, status });
  }

  const [activeCount, pendingCount, suspendedCount] = await Promise.all([
    prisma.user.count({ where: { memberId: { startsWith: "DEMO0" }, status: "ACTIVE" } }),
    prisma.user.count({ where: { memberId: { startsWith: "DEMO0" }, status: "PENDING" } }),
    prisma.user.count({ where: { memberId: { startsWith: "DEMO0" }, status: "SUSPENDED" } }),
  ]);

  console.log("\nDone.");
  console.log(`Members: ${MEMBER_COUNT} (ACTIVE: ${activeCount}, PENDING: ${pendingCount}, SUSPENDED: ${suspendedCount})`);
  console.log(`Products: ${products.length}`);
  console.log(`Download entitlements: ${entitlementsAssigned}`);
  console.log(`\nView: /admin/tree (enter DEMO000001-DEMO000004 as root), /admin/reports, /admin/members (filter by name "demo").`);
  console.log(`Remove this data later with: npm run db:clear-sample`);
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
