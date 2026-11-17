"use server";

import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { registerCricketTeam, calculateAge, SQUAD_SIZE, PLAYING_ROLES } from "@/lib/cricket";
import type { CricketActionState } from "@/lib/cricket-action-state";

const teamNameSchema = z.string().trim().min(2, "Enter a team name.").max(100);
const memberSchema = z.object({
  name: z.string().trim().min(2, "Enter the player's name.").max(100),
  nickname: z.string().trim().max(50).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Enter the player's city.").max(100),
  dateOfBirth: z
    .string()
    .min(1, "Enter the player's date of birth.")
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Enter a valid date of birth."),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number."),
  role: z.enum(PLAYING_ROLES, { message: "Select a playing role." }),
});

export async function registerCricketTeamAction(
  _prevState: CricketActionState,
  formData: FormData,
): Promise<CricketActionState> {
  const session = await getServerSession(authOptions);
  if (!session) return { status: "error", error: "You must be logged in." };

  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") values[key] = value;
  }

  const teamNameParsed = teamNameSchema.safeParse(formData.get("teamName"));
  const fieldErrors: Record<string, string[]> = {};
  if (!teamNameParsed.success) {
    fieldErrors.teamName = teamNameParsed.error.issues.map((i) => i.message);
  }

  const members = [];
  for (let i = 1; i <= SQUAD_SIZE; i++) {
    const parsed = memberSchema.safeParse({
      name: formData.get(`name_${i}`),
      nickname: formData.get(`nickname_${i}`),
      city: formData.get(`city_${i}`),
      dateOfBirth: formData.get(`dateOfBirth_${i}`),
      mobile: formData.get(`mobile_${i}`),
      role: formData.get(`role_${i}`),
    });
    if (!parsed.success) {
      fieldErrors[`player_${i}`] = parsed.error.issues.map((issue) => `Player ${i}: ${issue.message}`);
      continue;
    }

    const dateOfBirth = new Date(parsed.data.dateOfBirth);
    const age = calculateAge(dateOfBirth);
    if (age < 10 || age > 60) {
      fieldErrors[`player_${i}`] = [`Player ${i}: Age must be between 10 and 60 (currently ${age}).`];
      continue;
    }

    members.push({
      name: parsed.data.name,
      nickname: parsed.data.nickname || null,
      city: parsed.data.city,
      dateOfBirth,
      mobile: parsed.data.mobile,
      role: parsed.data.role,
    });
  }

  if (!teamNameParsed.success || Object.keys(fieldErrors).length > 0) {
    return {
      status: "error",
      error: "Please fix the errors below.",
      fieldErrors,
      values,
      submissionId: crypto.randomUUID(),
    };
  }

  try {
    const team = await registerCricketTeam(session.user.id, teamNameParsed.data, members);
    return { status: "success", teamCode: team.teamCode, teamName: team.teamName };
  } catch (error) {
    return {
      status: "error",
      error: error instanceof Error ? error.message : "Could not register your team.",
      values,
      submissionId: crypto.randomUUID(),
    };
  }
}
