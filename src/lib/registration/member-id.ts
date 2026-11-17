import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

function randomMemberId() {
  const digits = Math.floor(100000 + Math.random() * 900000);
  return `DPH${digits}`;
}

function isUniqueConstraintOn(error: unknown, field: string) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002" &&
    (error.meta?.target as string[] | undefined)?.includes(field)
  );
}

/**
 * Creates a User row (with its just-created registrations included) using a
 * randomly generated, globally unique memberId, retrying on collision.
 * `buildData` receives the candidate memberId and must return the
 * `user.create` data object.
 */
export async function createUserWithUniqueMemberId(
  buildData: (memberId: string) => Prisma.UserCreateInput,
) {
  const maxAttempts = 5;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const memberId = randomMemberId();
    try {
      return await prisma.user.create({
        data: buildData(memberId),
        include: { registrations: true },
      });
    } catch (error) {
      if (isUniqueConstraintOn(error, "memberId") && attempt < maxAttempts - 1) {
        continue;
      }
      throw error;
    }
  }
  throw new Error("Could not generate a unique Member ID. Please try again.");
}

export function isDuplicateAccountError(error: unknown) {
  return (
    isUniqueConstraintOn(error, "email") || isUniqueConstraintOn(error, "mobile")
  );
}
