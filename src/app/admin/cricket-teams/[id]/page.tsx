import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft, Trophy, Download } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getCricketTeamById, CRICKET_POINTS_STRUCTURE } from "@/lib/cricket";
import { CricketPaymentStatusControl } from "@/components/admin/cricket-payment-status-control";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

export default async function AdminCricketTeamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/cricket-teams");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const { id } = await params;
  const team = await getCricketTeamById(id);
  if (!team) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Link href="/admin/cricket-teams" className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        Back to Cricket Teams
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border border-navy-100 bg-white p-5 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={team.logoUrl ?? team.registeredBy.photoUrl ?? DEFAULT_AVATAR}
          alt=""
          className="h-14 w-14 shrink-0 rounded-xl border border-navy-100 object-cover"
        />
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold text-navy-900">{team.teamName}</h1>
          <p className="font-mono text-sm text-green-700">{team.teamCode}</p>
          <p className="mt-0.5 text-xs text-navy-500">
            Registered by {team.registeredBy.name} ({team.registeredBy.memberId})
          </p>
        </div>
        <CricketPaymentStatusControl teamId={team.id} status={team.paymentStatus} />
      </div>

      {(team.ownerName || team.managerName || team.captainName || team.viceCaptainName) && (
        <div className="mt-4 grid gap-3 rounded-2xl border border-navy-100 bg-white p-5 shadow-sm sm:grid-cols-2">
          <InfoRow label="Owner" value={team.ownerName} />
          <InfoRow label="Manager" value={team.managerName} detail={team.managerMobile} />
          <InfoRow label="Captain" value={team.captainName} detail={team.captainMobile} />
          <InfoRow label="Vice-captain" value={team.viceCaptainName} detail={team.viceCaptainMobile} />
        </div>
      )}

      <div className="mt-6 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">Photo</th>
              <th className="px-4 py-3 font-medium">Player</th>
              <th className="px-4 py-3 font-medium">Nickname</th>
              <th className="px-4 py-3 font-medium">City</th>
              <th className="px-4 py-3 font-medium">Date of Birth</th>
              <th className="px-4 py-3 font-medium">Age</th>
              <th className="px-4 py-3 font-medium">Mobile</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">ID proof</th>
            </tr>
          </thead>
          <tbody>
            {team.members.map((m) => (
              <tr key={m.id} className="border-t border-navy-100">
                <td className="px-4 py-3 text-navy-500">{m.position}</td>
                <td className="px-4 py-3">
                  {m.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.photoUrl} alt="" className="h-9 w-9 rounded-full border border-navy-100 object-cover" />
                  ) : (
                    <span className="text-navy-300">—</span>
                  )}
                </td>
                <td className="px-4 py-3 font-medium text-navy-900">{m.name}</td>
                <td className="px-4 py-3 text-navy-700">{m.nickname ?? "—"}</td>
                <td className="px-4 py-3 text-navy-700">{m.city}</td>
                <td className="px-4 py-3 text-navy-700">{m.dateOfBirth.toLocaleDateString("en-IN")}</td>
                <td className="px-4 py-3 text-navy-700">{m.age}</td>
                <td className="px-4 py-3 text-navy-700">{m.mobile}</td>
                <td className="px-4 py-3 text-navy-700">{m.role}</td>
                <td className="px-4 py-3">
                  {m.idProofStorageKey ? (
                    <a
                      href={`/api/admin/cricket-id-proof/${m.id}`}
                      className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
                    >
                      <Download size={13} />
                      Download
                    </a>
                  ) : (
                    <span className="text-navy-300">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          </table>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-navy-100 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Trophy size={16} className="text-green-700" />
          <h2 className="text-sm font-semibold text-navy-900">Points Structure</h2>
        </div>
        <p className="mt-1 text-xs text-navy-500">
          How teams are ranked in the tournament standings. Informational only — not a cash reward.
        </p>
        <div className="mt-3 overflow-hidden rounded-xl border border-navy-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead className="bg-navy-50 text-left text-navy-500">
              <tr>
                <th className="px-4 py-2 font-medium">Match outcome</th>
                <th className="px-4 py-2 font-medium">Points</th>
              </tr>
            </thead>
            <tbody>
              {CRICKET_POINTS_STRUCTURE.map((row) => (
                <tr key={row.outcome} className="border-t border-navy-100">
                  <td className="px-4 py-2 text-navy-900">{row.outcome}</td>
                  <td className="px-4 py-2 font-semibold text-navy-900">{row.points}</td>
                </tr>
              ))}
            </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, detail }: { label: string; value: string | null; detail?: string | null }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-navy-500">{label}</p>
      <p className="text-sm text-navy-900">
        {value}
        {detail && <span className="ml-1.5 font-mono text-xs text-navy-500">{detail}</span>}
      </p>
    </div>
  );
}
