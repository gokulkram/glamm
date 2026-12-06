import { prisma } from "@/lib/prisma";

const DEFAULT_REGISTRATION_AMOUNT_INR = 300;

export async function getRegistrationOrderAmountInr(): Promise<number> {
  const setting = await prisma.appSetting.findUnique({
    where: { key: "registration_order_amount_inr" },
  });
  const value = setting?.value;
  return typeof value === "number" ? value : DEFAULT_REGISTRATION_AMOUNT_INR;
}

export function generateOrderNumber() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${timestamp}-${random}`;
}
