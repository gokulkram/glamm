import path from "node:path";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

describe("mailer", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_PORT;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASSWORD;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("reports not configured when SMTP env vars are missing", async () => {
    const { isEmailConfigured } = await import("@/lib/mailer");
    expect(isEmailConfigured()).toBe(false);
  });

  it("reports configured once all 4 required SMTP env vars are set", async () => {
    process.env.SMTP_HOST = "smtp.example.com";
    process.env.SMTP_PORT = "587";
    process.env.SMTP_USER = "user@example.com";
    process.env.SMTP_PASSWORD = "secret";
    const { isEmailConfigured } = await import("@/lib/mailer");
    expect(isEmailConfigured()).toBe(true);
  });

  it("sendMail no-ops (never throws) when SMTP isn't configured", async () => {
    const { sendMail } = await import("@/lib/mailer");
    await expect(
      sendMail({ to: "someone@example.com", subject: "Test", text: "hi", html: "<p>hi</p>" }),
    ).resolves.toBeUndefined();
  });

  it("sendWelcomeEmail no-ops (never throws) when SMTP isn't configured", async () => {
    const { sendWelcomeEmail } = await import("@/lib/mailer");
    await expect(
      sendWelcomeEmail({ to: "someone@example.com", name: "Someone", memberId: "DPH000001", password: "12345678" }),
    ).resolves.toBeUndefined();
  });

  it("attaches the business plan PDF and the uploaded plan images to the welcome email", async () => {
    const { getMarketingAttachments } = await import("@/lib/mailer");
    const { prisma } = await import("@/lib/prisma");
    const attachments = await getMarketingAttachments();
    const planCount = await prisma.plan.count();

    expect(attachments[0]?.filename).toBe("business-plan.pdf");
    expect(attachments.length).toBeLessThanOrEqual(1 + planCount);
    expect(attachments.every((a) => a.path.includes(`${path.sep}public${path.sep}`))).toBe(true);
  });
});
