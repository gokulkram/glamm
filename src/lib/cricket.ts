import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const SQUAD_SIZE = 15;
export const PLAYING_ROLES = [
  "Opening Batsman",
  "Top Order Batsman",
  "Middle Order Batsman",
  "Lower Order Batsman",
  "Wicketkeeper Batsman",
  "Fast Bowler",
  "Medium Pace Bowler",
  "Spin Bowler",
  "All-Rounder",
  "Batting All-Rounder",
  "Bowling All-Rounder",
] as const;
export type PlayingRole = (typeof PLAYING_ROLES)[number];

export type CricketMemberInput = {
  name: string;
  nickname: string | null;
  city: string;
  dateOfBirth: Date;
  mobile: string;
  role: PlayingRole;
  photoUrl: string;
  idProofStorageKey: string;
  idProofFileName: string;
};

export type CricketTeamInput = {
  logoUrl: string;
  ownerName: string;
  managerName: string;
  managerMobile: string;
  captainName: string;
  captainMobile: string;
  viceCaptainName: string;
  viceCaptainMobile: string;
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

/** Every registered team, for the admin list view. */
export async function getAllCricketTeams() {
  return prisma.cricketTeam.findMany({
    include: {
      registeredBy: { select: { memberId: true, name: true, photoUrl: true } },
      members: { select: { id: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

/** One team's full roster, for the admin detail view. */
export async function getCricketTeamById(id: string) {
  return prisma.cricketTeam.findUnique({
    where: { id },
    include: {
      registeredBy: { select: { memberId: true, name: true, photoUrl: true } },
      members: { orderBy: { position: "asc" } },
    },
  });
}

/**
 * Standard tournament points structure shown alongside each team's roster —
 * informational scoring reference, not live standings (no matches have been
 * scheduled yet; see src/app/dashboard/cricket/page.tsx).
 */
export const CRICKET_POINTS_STRUCTURE = [
  { outcome: "Win", points: 2 },
  { outcome: "Tie / No Result", points: 1 },
  { outcome: "Loss", points: 0 },
] as const;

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
export async function registerCricketTeam(
  userId: string,
  teamName: string,
  team: CricketTeamInput,
  members: CricketMemberInput[],
) {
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
          logoUrl: team.logoUrl,
          ownerName: team.ownerName,
          managerName: team.managerName,
          managerMobile: team.managerMobile,
          captainName: team.captainName,
          captainMobile: team.captainMobile,
          viceCaptainName: team.viceCaptainName,
          viceCaptainMobile: team.viceCaptainMobile,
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
              photoUrl: m.photoUrl,
              idProofStorageKey: m.idProofStorageKey,
              idProofFileName: m.idProofFileName,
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

/**
 * Adds a substitute player to a team the member has already registered —
 * there's no cap on squad size beyond the initial 15, each addition just
 * takes the next open position. Fails if the member hasn't registered a
 * team yet.
 */
export async function addCricketTeamMember(userId: string, member: CricketMemberInput) {
  const team = await prisma.cricketTeam.findUnique({
    where: { registeredById: userId },
    include: { members: { select: { position: true } } },
  });
  if (!team) {
    throw new Error("Register your team before adding more players.");
  }

  const nextPosition = team.members.reduce((max, m) => Math.max(max, m.position), 0) + 1;

  return prisma.cricketTeamMember.create({
    data: {
      teamId: team.id,
      position: nextPosition,
      name: member.name,
      nickname: member.nickname,
      city: member.city,
      dateOfBirth: member.dateOfBirth,
      age: calculateAge(member.dateOfBirth),
      mobile: member.mobile,
      role: member.role,
      photoUrl: member.photoUrl,
      idProofStorageKey: member.idProofStorageKey,
      idProofFileName: member.idProofFileName,
    },
  });
}

export async function updateCricketPaymentStatus(teamId: string, status: "PENDING" | "PAID" | "WAIVED") {
  return prisma.cricketTeam.update({ where: { id: teamId }, data: { paymentStatus: status } });
}
