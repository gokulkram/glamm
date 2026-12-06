import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import { getServerSession } from "next-auth";
import { POST } from "@/app/api/payments/create-order/route";

const mockedGetServerSession = getServerSession as unknown as ReturnType<typeof vi.fn>;

function makeRequest(body: unknown) {
  return new NextRequest("http://localhost:3000/api/payments/create-order", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/payments/create-order — safe dev mode", () => {
  const originalKeyId = process.env.RAZORPAY_KEY_ID;
  const originalKeySecret = process.env.RAZORPAY_KEY_SECRET;

  beforeEach(() => {
    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    mockedGetServerSession.mockResolvedValue({ user: { id: "irrelevant-for-this-test" } });
  });

  afterEach(() => {
    if (originalKeyId) process.env.RAZORPAY_KEY_ID = originalKeyId;
    if (originalKeySecret) process.env.RAZORPAY_KEY_SECRET = originalKeySecret;
  });

  it("returns a clear 503 instead of crashing or faking a payment order", async () => {
    const res = await POST(makeRequest({ orderId: "does-not-matter" }));
    expect(res.status).toBe(503);
    const data = await res.json();
    expect(data.error).toMatch(/not configured/i);
  });

  it("requires authentication regardless of gateway configuration", async () => {
    mockedGetServerSession.mockResolvedValueOnce(null);
    const res = await POST(makeRequest({ orderId: "does-not-matter" }));
    expect(res.status).toBe(401);
  });
});
