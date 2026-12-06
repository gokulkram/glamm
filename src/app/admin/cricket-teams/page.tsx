import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Users, ArrowRight } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getAllCricketTeams, SQUAD_SIZE } from "@/lib/cricket";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

export default async function AdminCricketTeamsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/cricket-teams");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const teams = await getAllCricketTeams();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-semibold text-navy-900">Cricket Teams</h1>
      <p className="mt-1 text-sm text-navy-600">
        Every team registered for the tournament. Click a team to see its full roster and the points structure.
      </p>

      <div className="mt-6 space-y-3">
        {teams.map((team) => (
          <Link
            key={team.id}
            href={`/admin/cricket-teams/${team.id}`}
            className="card-hover flex items-center gap-3 rounded-xl border border-navy-100 bg-white p-4 shadow-sm hover:border-navy-200"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={team.logoUrl ?? team.registeredBy.photoUrl ?? DEFAULT_AVATAR}
              alt=""
              className="h-11 w-11 shrink-0 rounded-xl border border-navy-100 object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-navy-900">{team.teamName}</p>
              <p className="font-mono text-xs text-green-700">{team.teamCode}</p>
              <p className="mt-0.5 truncate text-xs text-navy-500">
                Registered by {team.registeredBy.name} ({team.registeredBy.memberId})
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                team.paymentStatus === "PAID"
                  ? "bg-green-100 text-green-700"
                  : team.paymentStatus === "WAIVED"
                    ? "bg-indigo-100 text-indigo-700"
                    : "bg-amber-100 text-amber-700"
              }`}
            >
              {team.paymentStatus}
            </span>
            <div className="flex shrink-0 items-center gap-1.5 text-xs text-navy-500">
              <Users size={14} />
              {team.members.length}/{SQUAD_SIZE}
            </div>
            <ArrowRight size={14} className="shrink-0 text-navy-400" />
          </Link>
        ))}
        {teams.length === 0 && <p className="text-sm text-navy-500">No teams registered yet.</p>}
      </div>
    </div>
  );
}
