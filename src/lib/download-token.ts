import { SignJWT, jwtVerify } from "jose";

function getSecret() {
  const secret = process.env.DOWNLOAD_URL_SIGNING_SECRET;
  if (!secret) throw new Error("DOWNLOAD_URL_SIGNING_SECRET is not configured.");
  return new TextEncoder().encode(secret);
}

export async function createDownloadToken(entitlementId: string) {
  return new SignJWT({ entitlementId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(getSecret());
}

export async function verifyDownloadToken(token: string): Promise<{ entitlementId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return typeof payload.entitlementId === "string"
      ? { entitlementId: payload.entitlementId }
      : null;
  } catch {
    return null;
  }
}
