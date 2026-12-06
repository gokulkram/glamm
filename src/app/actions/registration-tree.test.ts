import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { access } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { registerDirectEntry, registerReferralEntry } from "@/app/actions/registration";
import { initialActionState } from "@/lib/registration/types";
import { deleteMemberPhoto } from "@/lib/public-storage";

const EMAIL_FILTER = "dph-vitest-regtree";

function fd(obj: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(obj)) f.set(k, v);
  f.set("photo", new File(["fake-photo-bytes"], "photo.jpg", { type: "image/jpeg" }));
  return f;
}

function redirectPath(error: unknown): string | null {
  const digest = (error as { digest?: string })?.digest ?? "";
  const match = digest.match(/\/orders\/[a-z0-9]+/i);
  return match ? match[0] : null;
}

describe("registration actions create correct tree placements end-to-end", () => {
  async function cleanup() {
    const usersWithPhotos = await prisma.user.findMany({
      where: { email: { contains: EMAIL_FILTER } },
      select: { photoUrl: true, pendingPhotoUrl: true },
    });
    for (const u of usersWithPhotos) {
      await deleteMemberPhoto(u.photoUrl);
      await deleteMemberPhoto(u.pendingPhotoUrl);
    }

    await prisma.order.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.registration.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.silverPointLedger.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.goldenPointLedger.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.bonusPointLedger.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.referralRelationship.deleteMany({
      where: { referee: { email: { contains: EMAIL_FILTER } } },
    });
    await prisma.memberProfile.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
  }

  beforeAll(cleanup);

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("Direct Entry creates a root-level TreePlacement", async () => {
    try {
      await registerDirectEntry(
        initialActionState,
        fd({
          name: "Tree Root Direct",
          email: `${EMAIL_FILTER}-direct@example.com`,
          mobile: "9655555501",
          password: "Password123",
          confirmPassword: "Password123",
          consent: "on",
        }),
      );
    } catch {
      // redirect() throws by design
    }

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: `${EMAIL_FILTER}-direct@example.com` },
      include: { treePlacement: true },
    });
    expect(user.treePlacement).toBeTruthy();
    expect(user.treePlacement?.parentId).toBeNull();
    expect(user.treePlacement?.level).toBe(0);

    // The uploaded photo was saved to disk but waits for admin approval; until
    // then everyone sees a generic placeholder.
    expect(user.photoUrl).toMatch(/^\/avatars\//);
    expect(user.pendingPhotoUrl).toMatch(/^\/member-photos\//);
    expect(user.photoSubmittedAt).toBeInstanceOf(Date);
    const savedPath = path.resolve(process.cwd(), "public", user.pendingPhotoUrl!.replace(/^\//, ""));
    await expect(access(savedPath)).resolves.toBeUndefined();

    // Activate so this user can sponsor a referral in the next test.
    await prisma.user.update({ where: { id: user.id }, data: { status: "ACTIVE" } });
  });

  it("persists photo-visibility and chat privacy preferences, defaulting to the private options", async () => {
    try {
      await registerDirectEntry(
        initialActionState,
        fd({
          name: "Privacy Defaults Test",
          email: `${EMAIL_FILTER}-privacydefaults@example.com`,
          mobile: "9655555506",
          password: "Password123",
          confirmPassword: "Password123",
          consent: "on",
          // showPhotoToOthers / showOnlineStatus / chatReachability deliberately omitted.
        }),
      );
    } catch {
      // redirect() throws by design
    }

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: `${EMAIL_FILTER}-privacydefaults@example.com` },
      include: { profile: true },
    });
    expect(user.profile?.showPhotoToOthers).toBe(false);
    expect(user.profile?.showOnlineStatus).toBe(true);
    expect(user.profile?.chatReachability).toBe("LEGS_ONLY");
  });

  it("honors an explicit opt-out of online status (hidden 'off' fallback), not defaulting it back to true", async () => {
    try {
      await registerDirectEntry(
        initialActionState,
        fd({
          name: "Online Opt-Out Test",
          email: `${EMAIL_FILTER}-onlineoptout@example.com`,
          mobile: "9655555504",
          showOnlineStatus: "off",
          password: "Password123",
          confirmPassword: "Password123",
          consent: "on",
        }),
      );
    } catch {
      // redirect() throws by design
    }

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: `${EMAIL_FILTER}-onlineoptout@example.com` },
      include: { profile: true },
    });
    expect(user.profile?.showOnlineStatus).toBe(false);
  });

  it("persists an explicit opt-in to showing the photo and company-wide chat", async () => {
    try {
      await registerDirectEntry(
        initialActionState,
        fd({
          name: "Privacy Opt-In Test",
          email: `${EMAIL_FILTER}-privacyoptin@example.com`,
          mobile: "9655555505",
          showPhotoToOthers: "on",
          showOnlineStatus: "on",
          chatReachability: "ALL_COMPANY",
          password: "Password123",
          confirmPassword: "Password123",
          consent: "on",
        }),
      );
    } catch {
      // redirect() throws by design
    }

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: `${EMAIL_FILTER}-privacyoptin@example.com` },
      include: { profile: true },
    });
    expect(user.profile?.showPhotoToOthers).toBe(true);
    expect(user.profile?.chatReachability).toBe("ALL_COMPANY");
  });

  it("persists date of birth, gender, and city to the member's profile", async () => {
    try {
      await registerDirectEntry(
        initialActionState,
        fd({
          name: "DOB Gender Test",
          email: `${EMAIL_FILTER}-dobgender@example.com`,
          mobile: "9655555508",
          dateOfBirth: "1995-03-14",
          gender: "Female",
          city: "Chennai",
          password: "Password123",
          confirmPassword: "Password123",
          consent: "on",
        }),
      );
    } catch {
      // redirect() throws by design
    }

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: `${EMAIL_FILTER}-dobgender@example.com` },
      include: { profile: true },
    });
    expect(user.profile?.dateOfBirth?.toISOString().slice(0, 10)).toBe("1995-03-14");
    expect(user.profile?.gender).toBe("Female");
    expect(user.profile?.city).toBe("Chennai");
  });

  it("never takes nominee details at registration — they're added later from My Profile", async () => {
    try {
      await registerDirectEntry(
        initialActionState,
        fd({
          name: "Nominee Ignored",
          email: `${EMAIL_FILTER}-nominee@example.com`,
          mobile: "9655555591",
          nomineeName: "Lakshmi Devi",
          nomineeRelationship: "Mother",
          password: "Password123",
          confirmPassword: "Password123",
          consent: "on",
        }),
      );
    } catch {
      // redirect() throws by design
    }

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: `${EMAIL_FILTER}-nominee@example.com` },
      include: { profile: true },
    });
    expect(user.profile?.nomineeName).toBeNull();
    expect(user.profile?.nomineeRelationship).toBeNull();
  });

  it("leaves date of birth, gender, and city null when not provided (all optional)", async () => {
    try {
      await registerDirectEntry(
        initialActionState,
        fd({
          name: "No DOB Gender",
          email: `${EMAIL_FILTER}-nodobgender@example.com`,
          mobile: "9655555507",
          password: "Password123",
          confirmPassword: "Password123",
          consent: "on",
        }),
      );
    } catch {
      // redirect() throws by design
    }

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: `${EMAIL_FILTER}-nodobgender@example.com` },
      include: { profile: true },
    });
    expect(user.profile?.dateOfBirth).toBeNull();
    expect(user.profile?.gender).toBeNull();
    expect(user.profile?.city).toBeNull();
  });

  it("rejects registration without a profile photo", async () => {
    const formData = new FormData();
    formData.set("name", "No Photo Guy");
    formData.set("email", `${EMAIL_FILTER}-nophoto@example.com`);
    formData.set("mobile", "9655555509");
    formData.set("password", "Password123");
    formData.set("confirmPassword", "Password123");
    formData.set("consent", "on");
    // Deliberately no "photo" field.

    const result = await registerDirectEntry(initialActionState, formData);
    expect(result.status).toBe("error");

    const user = await prisma.user.findUnique({
      where: { email: `${EMAIL_FILTER}-nophoto@example.com` },
    });
    expect(user).toBeNull();
  });

  it("echoes back the other fields when only the mobile number is invalid", async () => {
    const formData = fd({
      name: "Echo Test User",
      email: `${EMAIL_FILTER}-echo@example.com`,
      mobile: "12345", // invalid: not a 10-digit Indian mobile number
      password: "Password123",
      confirmPassword: "Password123",
      consent: "on",
    });

    const result = await registerDirectEntry(initialActionState, formData);
    expect(result.status).toBe("error");
    if (result.status !== "error") throw new Error("expected error status");

    expect(result.fieldErrors?.mobile?.[0]).toMatch(/valid 10-digit/i);
    // The rest of what the member typed must come back unchanged, so the
    // form can restore it instead of making them retype everything.
    expect(result.values?.name).toBe("Echo Test User");
    expect(result.values?.email).toBe(`${EMAIL_FILTER}-echo@example.com`);
    expect(result.values?.consent).toBe("on");
    // Passwords are never echoed back.
    expect(result.values?.password).toBeUndefined();
    expect(result.values?.confirmPassword).toBeUndefined();
    expect(typeof result.submissionId).toBe("string");

    const user = await prisma.user.findUnique({
      where: { email: `${EMAIL_FILTER}-echo@example.com` },
    });
    expect(user).toBeNull();
  });

  it("Referral Entry places the new member under the referrer's TreePlacement", async () => {
    const referrer = await prisma.user.findUniqueOrThrow({
      where: { email: `${EMAIL_FILTER}-direct@example.com` },
      include: { treePlacement: true },
    });

    let orderPath: string | null = null;
    try {
      await registerReferralEntry(
        initialActionState,
        fd({
          name: "Tree Referral Child",
          email: `${EMAIL_FILTER}-referral@example.com`,
          mobile: "9655555502",
          password: "Password123",
          confirmPassword: "Password123",
          consent: "on",
          referralCode: referrer.memberId,
        }),
      );
    } catch (e) {
      orderPath = redirectPath(e);
    }
    expect(orderPath).toMatch(/^\/orders\//);

    const referred = await prisma.user.findUniqueOrThrow({
      where: { email: `${EMAIL_FILTER}-referral@example.com` },
      include: { treePlacement: true },
    });

    expect(referred.treePlacement?.parentId).toBe(referrer.treePlacement?.id);
    expect(referred.treePlacement?.level).toBe(1);
    expect(referred.treePlacement?.path).toBe(
      `${referrer.treePlacement?.path}.${referred.treePlacement?.id}`,
    );
  });
});
