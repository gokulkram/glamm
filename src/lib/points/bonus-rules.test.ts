import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  grantBankDetailsBonusPoints,
  grantOnlinePaymentBonusPoints,
  grantRegistrationPaymentBonusPoints,
  BONUS_BANK_DETAILS_RULE_CODE,
  BONUS_ONLINE_PAYMENT_RULE_CODE,
  BONUS_REGISTRATION_PAYMENT_RULE_CODE,
} from "@/lib/points/bonus-rules";

const EMAIL_FILTER = "dph-vitest-bonus-rules";

async function makeUser(memberId: string, email: string) {
  return prisma.user.create({
    data: {
      memberId,
      name: memberId,
      email,
      mobile: `92${memberId.slice(-8).padStart(8, "0")}`,
      passwordHash: "x",
      role: "MEMBER",
      status: "ACTIVE",
      profile: { create: { referralCode: memberId } },
    },
  });
}

async function setRuleEnabled(code: string, enabled: boolean, points: number) {
  await prisma.rewardRule.upsert({
    where: { code },
    update: { isEnabled: enabled, config: { points } },
    create: { code, name: "test", description: "test", isEnabled: enabled, config: { points } },
  });
}

describe("bonus points rules", () => {
  let originalBankRule: { isEnabled: boolean; config: unknown } | null;
  let originalPaymentRule: { isEnabled: boolean; config: unknown } | null;
  let originalRegistrationPaymentRule: { isEnabled: boolean; config: unknown } | null;

  async function cleanup() {
    await prisma.bonusPointLedger.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.memberProfile.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
  }

  beforeAll(async () => {
    await cleanup();
    const bankRule = await prisma.rewardRule.findUnique({ where: { code: BONUS_BANK_DETAILS_RULE_CODE } });
    originalBankRule = bankRule ? { isEnabled: bankRule.isEnabled, config: bankRule.config } : null;
    const paymentRule = await prisma.rewardRule.findUnique({ where: { code: BONUS_ONLINE_PAYMENT_RULE_CODE } });
    originalPaymentRule = paymentRule ? { isEnabled: paymentRule.isEnabled, config: paymentRule.config } : null;
    const registrationPaymentRule = await prisma.rewardRule.findUnique({ where: { code: BONUS_REGISTRATION_PAYMENT_RULE_CODE } });
    originalRegistrationPaymentRule = registrationPaymentRule
      ? { isEnabled: registrationPaymentRule.isEnabled, config: registrationPaymentRule.config }
      : null;
  });

  afterAll(async () => {
    await cleanup();
    if (originalBankRule) await setRuleEnabled(BONUS_BANK_DETAILS_RULE_CODE, originalBankRule.isEnabled, (originalBankRule.config as { points: number }).points);
    if (originalPaymentRule) await setRuleEnabled(BONUS_ONLINE_PAYMENT_RULE_CODE, originalPaymentRule.isEnabled, (originalPaymentRule.config as { points: number }).points);
    if (originalRegistrationPaymentRule) {
      await setRuleEnabled(
        BONUS_REGISTRATION_PAYMENT_RULE_CODE,
        originalRegistrationPaymentRule.isEnabled,
        (originalRegistrationPaymentRule.config as { points: number }).points,
      );
    }
    await prisma.$disconnect();
  });

  it("bank details: does nothing when the rule is disabled", async () => {
    await setRuleEnabled(BONUS_BANK_DETAILS_RULE_CODE, false, 5);
    const user = await makeUser("BONUSBANKOFF", `${EMAIL_FILTER}-bankoff@example.com`);
    await prisma.memberProfile.update({
      where: { userId: user.id },
      data: {
        bankAccountHolderName: "Test Holder",
        bankName: "Test Bank",
        bankAccountNumber: "123456789",
        bankIfscCode: "TEST0001234",
        bankBranchName: "Test Branch",
      },
    });
    await grantBankDetailsBonusPoints(user.id);
    const entries = await prisma.bonusPointLedger.findMany({ where: { userId: user.id } });
    expect(entries).toHaveLength(0);
  });

  it("bank details: does nothing when bank fields are incomplete", async () => {
    await setRuleEnabled(BONUS_BANK_DETAILS_RULE_CODE, true, 5);
    const user = await makeUser("BONUSBANKPART", `${EMAIL_FILTER}-bankpart@example.com`);
    await prisma.memberProfile.update({
      where: { userId: user.id },
      data: { bankAccountHolderName: "Test Holder", bankName: "Test Bank" }, // missing 3 fields
    });
    await grantBankDetailsBonusPoints(user.id);
    const entries = await prisma.bonusPointLedger.findMany({ where: { userId: user.id } });
    expect(entries).toHaveLength(0);
  });

  it("bank details: awards 5 PENDING points once all fields are complete, and never again", async () => {
    await setRuleEnabled(BONUS_BANK_DETAILS_RULE_CODE, true, 5);
    const user = await makeUser("BONUSBANKFULL", `${EMAIL_FILTER}-bankfull@example.com`);
    await prisma.memberProfile.update({
      where: { userId: user.id },
      data: {
        bankAccountHolderName: "Test Holder",
        bankName: "Test Bank",
        bankAccountNumber: "123456789",
        bankIfscCode: "TEST0001234",
        bankBranchName: "Test Branch",
      },
    });
    await grantBankDetailsBonusPoints(user.id);
    const entries = await prisma.bonusPointLedger.findMany({ where: { userId: user.id } });
    expect(entries).toHaveLength(1);
    expect(entries[0]?.points).toBe(5);
    expect(entries[0]?.status).toBe("APPROVED");
    expect(entries[0]?.sourceType).toBe("BANK_DETAILS_COMPLETE");

    // Editing the profile again (still complete) must not grant a second time.
    await grantBankDetailsBonusPoints(user.id);
    const entriesAfter = await prisma.bonusPointLedger.findMany({ where: { userId: user.id } });
    expect(entriesAfter).toHaveLength(1);
  });

  it("online payment: does nothing when the rule is disabled", async () => {
    await setRuleEnabled(BONUS_ONLINE_PAYMENT_RULE_CODE, false, 3);
    const user = await makeUser("BONUSPAYOFF", `${EMAIL_FILTER}-payoff@example.com`);
    await grantOnlinePaymentBonusPoints("fake-order-id-1", user.id);
    const entries = await prisma.bonusPointLedger.findMany({ where: { userId: user.id } });
    expect(entries).toHaveLength(0);
  });

  it("online payment: awards 3 APPROVED points once per order id, never twice for the same order", async () => {
    await setRuleEnabled(BONUS_ONLINE_PAYMENT_RULE_CODE, true, 3);
    const user = await makeUser("BONUSPAYON", `${EMAIL_FILTER}-payon@example.com`);
    await grantOnlinePaymentBonusPoints("fake-order-id-2", user.id);
    const entries = await prisma.bonusPointLedger.findMany({ where: { userId: user.id } });
    expect(entries).toHaveLength(1);
    expect(entries[0]?.points).toBe(3);
    expect(entries[0]?.status).toBe("APPROVED");
    expect(entries[0]?.sourceType).toBe("PRODUCT_PURCHASE_PAYMENT");

    await grantOnlinePaymentBonusPoints("fake-order-id-2", user.id); // same order again
    const entriesAfter = await prisma.bonusPointLedger.findMany({ where: { userId: user.id } });
    expect(entriesAfter).toHaveLength(1);
  });

  it("registration payment: does nothing when the rule is disabled", async () => {
    await setRuleEnabled(BONUS_REGISTRATION_PAYMENT_RULE_CODE, false, 3);
    const user = await makeUser("BONUSREGOFF", `${EMAIL_FILTER}-regoff@example.com`);
    await grantRegistrationPaymentBonusPoints("fake-reg-order-id-1", user.id);
    const entries = await prisma.bonusPointLedger.findMany({ where: { userId: user.id } });
    expect(entries).toHaveLength(0);
  });

  it("registration payment: awards 3 APPROVED points once per order id, never twice for the same order", async () => {
    await setRuleEnabled(BONUS_REGISTRATION_PAYMENT_RULE_CODE, true, 3);
    const user = await makeUser("BONUSREGON", `${EMAIL_FILTER}-regon@example.com`);
    await grantRegistrationPaymentBonusPoints("fake-reg-order-id-2", user.id);
    const entries = await prisma.bonusPointLedger.findMany({ where: { userId: user.id } });
    expect(entries).toHaveLength(1);
    expect(entries[0]?.points).toBe(3);
    expect(entries[0]?.status).toBe("APPROVED");
    expect(entries[0]?.sourceType).toBe("REGISTRATION_PAYMENT");

    await grantRegistrationPaymentBonusPoints("fake-reg-order-id-2", user.id); // same order again
    const entriesAfter = await prisma.bonusPointLedger.findMany({ where: { userId: user.id } });
    expect(entriesAfter).toHaveLength(1);
  });
});
