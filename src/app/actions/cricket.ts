"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  registerCricketTeam,
  addCricketTeamMember,
  updateCricketPaymentStatus,
  calculateAge,
  SQUAD_SIZE,
  PLAYING_ROLES,
} from "@/lib/cricket";
import { validateRegistrationPhoto, validateUploadedFile } from "@/lib/upload-validation";
import {
  generatePhotoFilename,
  saveCricketTeamLogo,
  saveCricketPlayerPhoto,
} from "@/lib/public-storage";
import { generateStorageKey, savePrivateFile } from "@/lib/storage";
import type { CricketActionState, AddMemberActionState } from "@/lib/cricket-action-state";

const teamNameSchema = z.string().trim().min(2, "Enter a team name.").max(100);
const mobileSchema = z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number.");

const teamDetailsSchema = z.object({
  ownerName: z.string().trim().min(2, "Enter the team owner's name.").max(100),
  managerName: z.string().trim().min(2, "Enter the manager's name.").max(100),
  managerMobile: mobileSchema,
  captainName: z.string().trim().min(2, "Enter the captain's name.").max(100),
  captainMobile: mobileSchema,
  viceCaptainName: z.string().trim().min(2, "Enter the vice-captain's name.").max(100),
  viceCaptainMobile: mobileSchema,
});

const memberSchema = z.object({
  name: z.string().trim().min(2, "Enter the player's name.").max(100),
  nickname: z.string().trim().max(50).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Enter the player's city.").max(100),
  dateOfBirth: z
    .string()
    .min(1, "Enter the player's date of birth.")
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Enter a valid date of birth."),
  mobile: mobileSchema,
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

  const fieldErrors: Record<string, string[]> = {};

  const teamNameParsed = teamNameSchema.safeParse(formData.get("teamName"));
  if (!teamNameParsed.success) {
    fieldErrors.teamName = teamNameParsed.error.issues.map((i) => i.message);
  }

  const teamDetailsParsed = teamDetailsSchema.safeParse({
    ownerName: formData.get("ownerName"),
    managerName: formData.get("managerName"),
    managerMobile: formData.get("managerMobile"),
    captainName: formData.get("captainName"),
    captainMobile: formData.get("captainMobile"),
    viceCaptainName: formData.get("viceCaptainName"),
    viceCaptainMobile: formData.get("viceCaptainMobile"),
  });
  if (!teamDetailsParsed.success) {
    for (const issue of teamDetailsParsed.error.issues) {
      const key = String(issue.path[0] ?? "teamDetails");
      fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
    }
  }

  const logoFile = formData.get("logo");
  if (!(logoFile instanceof File) || logoFile.size === 0) {
    fieldErrors.logo = ["Upload a team logo."];
  } else {
    const logoError = validateRegistrationPhoto(logoFile);
    if (logoError) fieldErrors.logo = [logoError];
  }

  type ParsedMember = {
    name: string;
    nickname: string | null;
    city: string;
    dateOfBirth: Date;
    mobile: string;
    role: (typeof PLAYING_ROLES)[number];
    photo: File;
    idProof: File;
  };
  const members: ParsedMember[] = [];

  for (let i = 1; i <= SQUAD_SIZE; i++) {
    const parsed = memberSchema.safeParse({
      name: formData.get(`name_${i}`),
      nickname: formData.get(`nickname_${i}`),
      city: formData.get(`city_${i}`),
      dateOfBirth: formData.get(`dateOfBirth_${i}`),
      mobile: formData.get(`mobile_${i}`),
      role: formData.get(`role_${i}`),
    });

    const playerErrors: string[] = [];
    let memberData: z.infer<typeof memberSchema> | null = null;
    if (!parsed.success) {
      playerErrors.push(...parsed.error.issues.map((issue) => `Player ${i}: ${issue.message}`));
    } else {
      memberData = parsed.data;
    }

    const photo = formData.get(`photo_${i}`);
    if (!(photo instanceof File) || photo.size === 0) {
      playerErrors.push(`Player ${i}: Upload a photo.`);
    } else {
      const photoError = validateRegistrationPhoto(photo);
      if (photoError) playerErrors.push(`Player ${i}: ${photoError}`);
    }

    const idProof = formData.get(`idProof_${i}`);
    if (!(idProof instanceof File) || idProof.size === 0) {
      playerErrors.push(`Player ${i}: Upload an ID proof.`);
    } else {
      const idProofError = validateUploadedFile(idProof);
      if (idProofError) playerErrors.push(`Player ${i}: ${idProofError}`);
    }

    if (playerErrors.length > 0 || !memberData) {
      fieldErrors[`player_${i}`] = playerErrors;
      continue;
    }

    const dateOfBirth = new Date(memberData.dateOfBirth);
    const age = calculateAge(dateOfBirth);
    if (age < 10 || age > 60) {
      fieldErrors[`player_${i}`] = [`Player ${i}: Age must be between 10 and 60 (currently ${age}).`];
      continue;
    }

    members.push({
      name: memberData.name,
      nickname: memberData.nickname || null,
      city: memberData.city,
      dateOfBirth,
      mobile: memberData.mobile,
      role: memberData.role,
      photo: photo as File,
      idProof: idProof as File,
    });
  }

  if (!teamNameParsed.success || !teamDetailsParsed.success || Object.keys(fieldErrors).length > 0) {
    return {
      status: "error",
      error: "Please fix the errors below.",
      fieldErrors,
      values,
      submissionId: crypto.randomUUID(),
    };
  }

  try {
    const logoFilename = generatePhotoFilename((logoFile as File).name);
    const logoUrl = await saveCricketTeamLogo(logoFilename, Buffer.from(await (logoFile as File).arrayBuffer()));

    const memberInputs = await Promise.all(
      members.map(async (m) => {
        const photoFilename = generatePhotoFilename(m.photo.name);
        const photoUrl = await saveCricketPlayerPhoto(photoFilename, Buffer.from(await m.photo.arrayBuffer()));

        const idProofStorageKey = generateStorageKey(m.idProof.name);
        await savePrivateFile(idProofStorageKey, Buffer.from(await m.idProof.arrayBuffer()));

        return {
          name: m.name,
          nickname: m.nickname,
          city: m.city,
          dateOfBirth: m.dateOfBirth,
          mobile: m.mobile,
          role: m.role,
          photoUrl,
          idProofStorageKey,
          idProofFileName: m.idProof.name,
        };
      }),
    );

    const team = await registerCricketTeam(
      session.user.id,
      teamNameParsed.data,
      { logoUrl, ...teamDetailsParsed.data },
      memberInputs,
    );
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

export async function addCricketTeamMemberAction(
  _prevState: AddMemberActionState,
  formData: FormData,
): Promise<AddMemberActionState> {
  const session = await getServerSession(authOptions);
  if (!session) return { status: "error", error: "You must be logged in." };

  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") values[key] = value;
  }

  const fieldErrors: Record<string, string[]> = {};

  const parsed = memberSchema.safeParse({
    name: formData.get("name"),
    nickname: formData.get("nickname"),
    city: formData.get("city"),
    dateOfBirth: formData.get("dateOfBirth"),
    mobile: formData.get("mobile"),
    role: formData.get("role"),
  });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "member");
      fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
    }
  }

  const photo = formData.get("photo");
  if (!(photo instanceof File) || photo.size === 0) {
    fieldErrors.photo = ["Upload a photo."];
  } else {
    const photoError = validateRegistrationPhoto(photo);
    if (photoError) fieldErrors.photo = [photoError];
  }

  const idProof = formData.get("idProof");
  if (!(idProof instanceof File) || idProof.size === 0) {
    fieldErrors.idProof = ["Upload an ID proof."];
  } else {
    const idProofError = validateUploadedFile(idProof);
    if (idProofError) fieldErrors.idProof = [idProofError];
  }

  if (parsed.success) {
    const age = calculateAge(new Date(parsed.data.dateOfBirth));
    if (age < 10 || age > 60) {
      fieldErrors.dateOfBirth = [...(fieldErrors.dateOfBirth ?? []), `Age must be between 10 and 60 (currently ${age}).`];
    }
  }

  if (!parsed.success || Object.keys(fieldErrors).length > 0) {
    return {
      status: "error",
      error: "Please fix the errors below.",
      fieldErrors,
      values,
      submissionId: crypto.randomUUID(),
    };
  }

  try {
    const photoFilename = generatePhotoFilename((photo as File).name);
    const photoUrl = await saveCricketPlayerPhoto(photoFilename, Buffer.from(await (photo as File).arrayBuffer()));

    const idProofStorageKey = generateStorageKey((idProof as File).name);
    await savePrivateFile(idProofStorageKey, Buffer.from(await (idProof as File).arrayBuffer()));

    await addCricketTeamMember(session.user.id, {
      name: parsed.data.name,
      nickname: parsed.data.nickname || null,
      city: parsed.data.city,
      dateOfBirth: new Date(parsed.data.dateOfBirth),
      mobile: parsed.data.mobile,
      role: parsed.data.role,
      photoUrl,
      idProofStorageKey,
      idProofFileName: (idProof as File).name,
    });

    revalidatePath("/dashboard/cricket");
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      error: error instanceof Error ? error.message : "Could not add this player.",
      values,
      submissionId: crypto.randomUUID(),
    };
  }
}

export async function updateCricketPaymentStatusAction(
  teamId: string,
  status: "PENDING" | "PAID" | "WAIVED",
): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return { ok: false, error: "Not authorized." };
  }

  await updateCricketPaymentStatus(teamId, status);
  revalidatePath(`/admin/cricket-teams/${teamId}`);
  return { ok: true };
}
