import { describe, it, expect } from "vitest";
import { capitalName, memberCreatedSchema } from "@/lib/registration/schemas";

describe("registration names are saved in CAPITAL letters", () => {
  it("turns any typed name into capitals and trims it", () => {
    expect(capitalName.parse("  mathu sri  ")).toBe("MATHU SRI");
    expect(capitalName.parse("Priya Reddy")).toBe("PRIYA REDDY");
  });

  it("still requires at least 2 characters", () => {
    expect(capitalName.safeParse(" a ").success).toBe(false);
  });

  it("applies to the customer name on Member-Created registration too", () => {
    const parsed = memberCreatedSchema.safeParse({
      customerName: "ravi kumar",
      customerEmail: "ravi@example.com",
      customerMobile: "9876543210",
      initialPassword: "password123",
      consent: "on",
    });
    expect(parsed.success && parsed.data.customerName).toBe("RAVI KUMAR");
  });
});
