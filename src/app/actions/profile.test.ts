import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { getServerSession } from "next-auth";
import {
  updatePersonalInfo,
  updateEducationInfo,
  updateJobInfo,
  updateHobbyInfo,
  updateFamilyInfo,
  updateSportsInfo,
  updateBankDetails,
  updateProfilePhoto,
  updatePrivacySettings,
  changeOwnPassword,
} from "@/app/actions/profile";
import { initialProfileActionState } from "@/lib/profile-action-state";

const mockedGetServerSession = getServerSession as unknown as ReturnType<typeof vi.fn>;

const EMAIL_FILTER = "dph-vitest-profile";

function fd(obj: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(obj)) f.set(k, v);
  return f;
}

describe("member profile actions", () => {
  let userId: string;

  beforeAll(async () => {
    await prisma.bonusPointLedger.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.memberProfile.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });

    const passwordHash = await bcrypt.hash("OldPassword123", 12);
    const user = await prisma.user.create({
      data: {
        memberId: "DPHPROFILE1",
        name: "Profile Tester",
        email: `${EMAIL_FILTER}@example.com`,
        mobile: "9611111111",
        passwordHash,
        role: "MEMBER",
        status: "ACTIVE",
        profile: { create: { referralCode: "DPHPROFILE1" } },
      },
    });
    userId = user.id;

    mockedGetServerSession.mockResolvedValue({ user: { id: userId, role: "MEMBER" } });
  });

  afterAll(async () => {
    await prisma.bonusPointLedger.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.memberProfile.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
    await prisma.$disconnect();
  });

  it("updates name and personal detail fields", async () => {
    const result = await updatePersonalInfo(
      initialProfileActionState,
      fd({
        name: "Updated Name",
        address: "123 Main St",
        city: "Coimbatore",
        state: "Tamil Nadu",
        pincode: "641107",
        dateOfBirth: "1990-05-15",
        gender: "Female",
        bloodGroup: "O+",
        maritalStatus: "Single",
      }),
    );
    expect(result.status).toBe("success");

    const updated = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { profile: true },
    });
    expect(updated.name).toBe("Updated Name");
    expect(updated.profile?.city).toBe("Coimbatore");
    expect(updated.profile?.dateOfBirth?.toISOString().slice(0, 10)).toBe("1990-05-15");
  });

  it("updates each single-field section independently", async () => {
    expect((await updateEducationInfo(initialProfileActionState, fd({ educationDetails: "B.Tech Computer Science" }))).status).toBe("success");
    expect((await updateJobInfo(initialProfileActionState, fd({ jobDetails: "Software Engineer" }))).status).toBe("success");
    expect((await updateHobbyInfo(initialProfileActionState, fd({ hobbies: "Reading, cycling" }))).status).toBe("success");
    expect((await updateFamilyInfo(initialProfileActionState, fd({ familyDetails: "Spouse: none" }))).status).toBe("success");
    expect((await updateSportsInfo(initialProfileActionState, fd({ sportsDetails: "Badminton" }))).status).toBe("success");

    const updated = await prisma.memberProfile.findUniqueOrThrow({ where: { userId } });
    expect(updated.educationDetails).toBe("B.Tech Computer Science");
    expect(updated.jobDetails).toBe("Software Engineer");
    expect(updated.hobbies).toBe("Reading, cycling");
    expect(updated.familyDetails).toBe("Spouse: none");
    expect(updated.sportsDetails).toBe("Badminton");
  });

  it("rejects an update with a too-short name", async () => {
    const result = await updatePersonalInfo(initialProfileActionState, fd({ name: "A" }));
    expect(result.status).toBe("error");
  });

  it("updates bank details", async () => {
    const result = await updateBankDetails(
      initialProfileActionState,
      fd({
        bankAccountHolderName: "Updated Name",
        bankName: "State Bank of India",
        bankAccountNumber: "123456789012",
        bankIfscCode: "sbin0001234",
        bankBranchName: "Coimbatore Main",
      }),
    );
    expect(result.status).toBe("success");

    const updated = await prisma.memberProfile.findUniqueOrThrow({ where: { userId } });
    expect(updated.bankName).toBe("State Bank of India");
    expect(updated.bankAccountNumber).toBe("123456789012");
    // IFSC is normalized to uppercase regardless of how it was typed.
    expect(updated.bankIfscCode).toBe("SBIN0001234");
    expect(updated.bankBranchName).toBe("Coimbatore Main");
  });

  it("rejects an invalid IFSC code", async () => {
    const result = await updateBankDetails(initialProfileActionState, fd({ bankIfscCode: "NOTVALID" }));
    expect(result.status).toBe("error");
  });

  it("rejects a non-numeric bank account number", async () => {
    const result = await updateBankDetails(initialProfileActionState, fd({ bankAccountNumber: "abc123" }));
    expect(result.status).toBe("error");
  });

  it("allows bank details to be left blank", async () => {
    const result = await updateBankDetails(initialProfileActionState, fd({}));
    expect(result.status).toBe("success");

    const updated = await prisma.memberProfile.findUniqueOrThrow({ where: { userId } });
    expect(updated.bankAccountNumber).toBeNull();
    expect(updated.bankIfscCode).toBeNull();
  });

  it("saves privacy/chat settings, defaulting photo visibility off and chat reachability to legs-only", async () => {
    const result = await updatePrivacySettings(initialProfileActionState, fd({}));
    expect(result.status).toBe("success");

    const updated = await prisma.memberProfile.findUniqueOrThrow({ where: { userId } });
    expect(updated.showPhotoToOthers).toBe(false);
    expect(updated.showOnlineStatus).toBe(true); // defaults to checked (true) when the field is absent.
    expect(updated.chatReachability).toBe("LEGS_ONLY");
  });

  it("saves an explicit opt-in to photo visibility and company-wide chat", async () => {
    const result = await updatePrivacySettings(
      initialProfileActionState,
      fd({ showPhotoToOthers: "on", showOnlineStatus: "off", chatReachability: "ALL_COMPANY" }),
    );
    expect(result.status).toBe("success");

    const updated = await prisma.memberProfile.findUniqueOrThrow({ where: { userId } });
    expect(updated.showPhotoToOthers).toBe(true);
    expect(updated.showOnlineStatus).toBe(false);
    expect(updated.chatReachability).toBe("ALL_COMPANY");
  });

  it("rejects a password change with the wrong current password", async () => {
    const result = await changeOwnPassword(
      initialProfileActionState,
      fd({ currentPassword: "WrongPassword", newPassword: "NewPassword123", confirmPassword: "NewPassword123" }),
    );
    expect(result.status).toBe("error");
  });

  it("rejects a password change when confirmation doesn't match", async () => {
    const result = await changeOwnPassword(
      initialProfileActionState,
      fd({ currentPassword: "OldPassword123", newPassword: "NewPassword123", confirmPassword: "Mismatch123" }),
    );
    expect(result.status).toBe("error");
  });

  it("changes the password when the current password is correct", async () => {
    const result = await changeOwnPassword(
      initialProfileActionState,
      fd({ currentPassword: "OldPassword123", newPassword: "NewPassword123", confirmPassword: "NewPassword123" }),
    );
    expect(result.status).toBe("success");

    const updated = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(await bcrypt.compare("NewPassword123", updated.passwordHash)).toBe(true);
    expect(await bcrypt.compare("OldPassword123", updated.passwordHash)).toBe(false);
  });

  it("rejects a photo update with no file selected", async () => {
    const result = await updateProfilePhoto(initialProfileActionState, new FormData());
    expect(result.status).toBe("error");
  });

  it("rejects a photo that isn't an allowed image type", async () => {
    const f = new FormData();
    f.set("photo", new File(["not an image"], "notes.txt", { type: "text/plain" }));
    const result = await updateProfilePhoto(initialProfileActionState, f);
    expect(result.status).toBe("error");
  });

  it("saves a valid photo and updates the user's photoUrl, replacing the old one", async () => {
    const f1 = new FormData();
    f1.set("photo", new File(["first-photo-bytes"], "first.jpg", { type: "image/jpeg" }));
    const result1 = await updateProfilePhoto(initialProfileActionState, f1);
    expect(result1.status).toBe("success");

    const afterFirst = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(afterFirst.photoUrl).toMatch(/^\/member-photos\/.+\.jpg$/);
    const firstPhotoUrl = afterFirst.photoUrl;

    const f2 = new FormData();
    f2.set("photo", new File(["second-photo-bytes"], "second.png", { type: "image/png" }));
    const result2 = await updateProfilePhoto(initialProfileActionState, f2);
    expect(result2.status).toBe("success");

    const afterSecond = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(afterSecond.photoUrl).toMatch(/^\/member-photos\/.+\.png$/);
    expect(afterSecond.photoUrl).not.toBe(firstPhotoUrl);
  });
});
