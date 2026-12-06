import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const SQUAD_SIZE = 15;
export const PLAYING_ROLES = ["Batsman", "Bowler", "All-rounder", "Wicket-keeper"] as const;
export type PlayingRole = (typeof PLAYING_ROLES)[number];

export type CricketMemberInput = {
  name: string;
  nickname: string | null;
  city: string;
  dateOfBirth: Date;
  mobile: string;
  role: PlayingRole;
};

function randomTeamCode() {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `CKT-${digits}`;
}

/** Whole years from dateOfBirth to today. */
export function calculateAge(dateOfBirth: Date): number {
  const today = new Date();
  let age = today.getFullYear() - dateOfBirth.getFullYear();
  const beforeBirthdayThisYear =
    today.getMonth() < dateOfBirth.getMonth() ||
    (today.getMonth() === dateOfBirth.getMonth() && today.getDate() < dateOfBirth.getDate());
  if (beforeBirthdayThisYear) age--;
  return age;
}

function isUniqueConstraintOn(error: unknown, field: string) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002" &&
    (error.meta?.target as string[] | undefined)?.includes(field)
  );
}

export async function getMyCricketTeam(userId: string) {
  return prisma.cricketTeam.findUnique({
    where: { registeredById: userId },
    include: { members: { orderBy: { position: "asc" } } },
  });
}

/** Cricket team entry is limited to members who joined via Referral Entry. */
export async function isEligibleForCricketRegistration(userId: string): Promise<boolean> {
  const registration = await prisma.registration.findFirst({
    where: { userId, method: "REFERRAL_ENTRY" },
  });
  return !!registration;
}

/**
 * Registers a 15-member cricket team for a member, generating a unique team
 * code (retrying on collision, same pattern as member-id.ts). One team per
 * member — a second attempt fails with a clear error rather than silently
 * creating a duplicate squad. Limited to members who joined via Referral
 * Entry.
 */
export async function registerCricketTeam(userId: string, teamName: string, members: CricketMemberInput[]) {
  if (members.length !== SQUAD_SIZE) {
    throw new Error(`A squad must have exactly ${SQUAD_SIZE} players.`);
  }

  const eligible = await isEligibleForCricketRegistration(userId);
  if (!eligible) {
    throw new Error("Only members who joined via Referral Entry can register a cricket team.");
  }

  const existing = await prisma.cricketTeam.findUnique({ where: { registeredById: userId } });
  if (existing) {
    throw new Error("You've already registered a team for this tournament.");
  }

  const maxAttempts = 5;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const teamCode = randomTeamCode();
    try {
      return await prisma.cricketTeam.create({
        data: {
          teamCode,
          teamName,
          registeredById: userId,
          members: {
            create: members.map((m, index) => ({
              position: index + 1,
              name: m.name,
              nickname: m.nickname,
              city: m.city,
              dateOfBirth: m.dateOfBirth,
              age: calculateAge(m.dateOfBirth),
              mobile: m.mobile,
              role: m.role,
            })),
          },
        },
        include: { members: { orderBy: { position: "asc" } } },
      });
    } catch (error) {
      if (isUniqueConstraintOn(error, "teamCode") && attempt < maxAttempts - 1) continue;
      if (isUniqueConstraintOn(error, "registeredById")) {
        throw new Error("You've already registered a team for this tournament.");
      }
      throw error;
    }
  }
  throw new Error("Could not generate a unique team code. Please try again.");
}
