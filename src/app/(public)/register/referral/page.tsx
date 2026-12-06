import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { recordReferralLinkVisit } from "@/lib/registration/referral-tracking";

export default async function ReferralEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const params = await searchParams;
  const refQuery = params.ref ? `ref=${encodeURIComponent(params.ref)}` : "";

  // A signed-in member registering someone gets the same form inside their
  // member layout.
  const session = await getServerSession(authOptions);
  if (session?.user.role === "MEMBER") {
    redirect(`/dashboard/register/referral${refQuery ? `?${refQuery}` : ""}`);
  }

  // Shared referral links still land here so the visit is counted; the form
  // itself is shown in the right-hand panel of the login page.
  if (params.ref) await recordReferralLinkVisit(params.ref);
  redirect(`/login?form=referral${refQuery ? `&${refQuery}` : ""}`);
}
