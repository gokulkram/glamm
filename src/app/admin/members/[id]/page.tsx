import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft, History, FileText, Pencil, Receipt } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getMemberDetail } from "@/lib/admin/member-management";
import { ageFromDate } from "@/lib/nominee";
import { ownerViewPhotoUrl } from "@/lib/photo-approval";
import { prisma } from "@/lib/prisma";
import { getJourneyResult, PAYOUT_KIND } from "@/lib/benefit-achiever";
import { JourneyResultCard } from "@/components/benefit/journey-result-card";
import { MemberStatusSelect } from "@/components/admin/member-status-select";
import { ResetMemberPasswordButton } from "@/components/admin/reset-member-password-button";

export default async function MemberProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session) redirect(`/login?callbackUrl=/admin/members/${id}`);
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const member = await getMemberDetail(id);
  if (!member) notFound();
  const isPointsHolder = member.role === "MEMBER" || member.role === "CUSTOMER";
  const [journey, journeyPrizeGiven] = isPointsHolder
    ? await Promise.all([
        getJourneyResult(member.id),
        prisma.benefitPayout.findFirst({ where: { userId: member.id, kind: PAYOUT_KIND.JOURNEY }, select: { paidAt: true } }),
      ])
    : [null, null];

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href="/admin/members/all" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        All Members
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-navy-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            {/* Admins see the newest upload even while it waits for approval. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ownerViewPhotoUrl(member) ?? "/avatars/default-avatar.svg"}
              alt=""
              className="h-16 w-16 rounded-full border border-navy-100 object-cover"
            />
            {member.pendingPhotoUrl && (
              <Link
                href="/admin/approvals"
                title="This photo is waiting for approval — open Approval"
                className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-bold text-white shadow hover:bg-amber-600"
              >
                Pending
              </Link>
            )}
          </div>
          <div>
            <h1 className="text-xl font-semibold text-navy-900">{member.name}</h1>
            <p className="font-mono text-sm text-navy-500">{member.memberId}</p>
            <p className="text-sm text-navy-600">
              {member.email} · {member.mobile}
            </p>
            <p className="mt-1 text-xs text-navy-500">
              {member.role} · Joined {member.createdAt.toLocaleDateString("en-IN")}
              {member.treePlacement && <> · Level {member.treePlacement.level}</>}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          {member.role === "SUPER_ADMIN" ? (
            <span className="text-xs text-navy-500">{member.status}</span>
          ) : (
            <MemberStatusSelect userId={member.id} status={member.status} />
          )}
          <ResetMemberPasswordButton userId={member.id} />
        </div>
      </div>

      {member.profile && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <InfoBlock label="City" value={member.profile.city} />
          <InfoBlock label="State" value={member.profile.state} />
          <InfoBlock label="Gender" value={member.profile.gender} />
          <InfoBlock
            label="Date of birth"
            value={member.profile.dateOfBirth ? member.profile.dateOfBirth.toLocaleDateString("en-IN") : null}
          />
          <InfoBlock label="Nominee name" value={member.profile.nomineeName} />
          <InfoBlock label="Nominee relationship" value={member.profile.nomineeRelationship} />
          <InfoBlock
            label="Nominee date of birth / age"
            value={
              member.profile.nomineeDateOfBirth
                ? `${member.profile.nomineeDateOfBirth.toLocaleDateString("en-IN")} (age ${ageFromDate(member.profile.nomineeDateOfBirth) ?? "—"})`
                : null
            }
          />
        </div>
      )}

      {journey && (
        <div className="mt-6">
          <JourneyResultCard result={journey} prizeGivenOn={journeyPrizeGiven?.paidAt} viewer="admin" />
        </div>
      )}

      {member.registrations.length > 0 && (
        <div className="mt-6 rounded-xl border border-navy-100 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-navy-900">Registration history</h2>
          <ul className="mt-2 space-y-1 text-sm text-navy-600">
            {member.registrations.map((r) => (
              <li key={r.id}>
                {r.method} — {r.status} ({r.createdAt.toLocaleDateString("en-IN")})
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ProfileLinkCard href={`/admin/members/${id}/login-history`} icon={History} title="Login History" />
        <ProfileLinkCard href={`/admin/members/${id}/documents`} icon={FileText} title="Documents / KYC" />
        <ProfileLinkCard href={`/admin/members/${id}/edit`} icon={Pencil} title="Edit Details" />
        <ProfileLinkCard href={`/admin/members/${id}/statement`} icon={Receipt} title="Account Statement" />
      </div>
    </div>
  );
}

function InfoBlock({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-xl border border-navy-100 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-navy-500">{label}</p>
      <p className="mt-1 text-sm text-navy-900">{value ?? "—"}</p>
    </div>
  );
}

function ProfileLinkCard({ href, icon: Icon, title }: { href: string; icon: typeof History; title: string }) {
  return (
    <Link
      href={href}
      className="card-hover flex items-center gap-3 rounded-xl border border-navy-100 bg-white p-4 text-sm font-medium text-navy-900 shadow-sm hover:border-navy-200"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-600">
        <Icon size={16} />
      </span>
      {title}
    </Link>
  );
}
