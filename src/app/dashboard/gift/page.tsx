import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Trophy } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getChatContacts } from "@/lib/chat";
import { getMemberSummary } from "@/lib/member-summary";
import { journeyEndDate } from "@/lib/points/nine-tier-journey";
import { MemberPageShell } from "@/components/dashboard/member-page-shell";

const STAGES = [
  { stage: 1, silverPoints: 29500, prize: "Maruti Car", value: "₹12,50,000", image: "/gift-samples/car.svg" },
  { stage: 2, silverPoints: 23000, prize: "Honda", value: "₹2,50,000", image: "/gift-samples/bike.svg" },
  { stage: 3, silverPoints: 18000, prize: "Scooty", value: "₹1,25,000", image: "/gift-samples/scooter.svg" },
  { stage: 4, silverPoints: 13000, prize: "Mobile", value: "₹50,000", image: "/gift-samples/mobile.svg" },
];

export default async function GiftPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/dashboard/gift");
  if (session.user.role === "SUPER_ADMIN") redirect("/admin");

  const { user } = session;
  const isMember = user.role === "MEMBER";

  const [treePlacement, teamContacts, selfSummary, selfUser] = await Promise.all([
    isMember ? prisma.treePlacement.findUnique({ where: { userId: user.id } }) : null,
    isMember ? getChatContacts(user.id) : [],
    isMember ? getMemberSummary(user.id, true) : null,
    isMember ? prisma.user.findUnique({ where: { id: user.id }, select: { createdAt: true } }) : null,
  ]);

  const myPoints = selfSummary?.stats.silverPoints ?? 0;
  const myStage = STAGES.find((s) => myPoints >= s.silverPoints) ?? null;
  const deadline = selfUser ? journeyEndDate(selfUser.createdAt, 50) : null;
  const daysLeft = deadline ? Math.max(0, Math.ceil((deadline.getTime() - Date.now()) / (24 * 60 * 60 * 1000))) : null;

  return (
    <MemberPageShell
      name={user.name}
      memberId={user.memberId}
      isMember={isMember}
      level={treePlacement?.level ?? null}
      teamContacts={teamContacts}
    >
      <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-gold-500 to-amber-600 px-6 py-5 text-center text-white shadow-sm">
        <h1 className="text-lg font-bold tracking-wide sm:text-xl">
          🎁 GIFT ONLY FOR QUICK ACHIEVER (50 DAYS)
        </h1>
      </div>

      {isMember && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy-100 bg-white p-4 text-sm shadow-sm">
          <div>
            <span className="font-semibold text-navy-900">{myPoints}</span>{" "}
            <span className="text-navy-600">Silver Points accumulated</span>
          </div>
          <div className="text-navy-600">
            {daysLeft !== null ? (
              daysLeft > 0 ? (
                <>
                  <span className="font-semibold text-navy-900">{daysLeft}</span> day{daysLeft === 1 ? "" : "s"} left
                  in your 50-day journey
                </>
              ) : (
                "Your 50-day journey has ended"
              )
            ) : null}
          </div>
          <div>
            {myStage ? (
              <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                Currently qualifies for Stage {myStage.stage}
              </span>
            ) : (
              <span className="rounded-full bg-navy-50 px-3 py-1 text-xs font-medium text-navy-500">
                No stage reached yet
              </span>
            )}
          </div>
        </div>
      )}

      <div className="mt-6 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-premium">
        <table className="w-full text-sm">
          <thead className="bg-navy-50 text-left text-navy-500">
            <tr>
              <th className="px-4 py-3 font-medium">Stage</th>
              <th className="px-4 py-3 font-medium">Silver Points</th>
              <th className="px-4 py-3 font-medium">Prize (any one)*</th>
              <th className="px-4 py-3 font-medium">Gift Value*</th>
            </tr>
          </thead>
          <tbody>
            {STAGES.map((row) => {
              const reached = isMember && myPoints >= row.silverPoints;
              return (
                <tr key={row.stage} className={`border-t border-navy-100 ${reached ? "bg-green-50/50" : ""}`}>
                  <td className="px-4 py-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold-100 text-xs font-bold text-gold-700">
                      {row.stage}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-navy-900">{row.silverPoints.toLocaleString()}</td>
                  <td className="px-4 py-3 text-navy-800">
                    <span className="flex items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={row.image}
                        alt={`Sample image — ${row.prize}`}
                        className="h-10 w-14 shrink-0 rounded-md border border-navy-100 object-cover"
                      />
                      <span className="flex items-center gap-1.5">
                        <Trophy size={14} className="text-gold-500" />
                        {row.prize}
                      </span>
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-navy-900">{row.value}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-xs text-navy-500">
        * Only one prize per member, at the highest stage reached within the 50-day journey window.
        Gifts are not cash, not withdrawable funds, and not a promise of income — any reward tied to
        Silver Points is disabled pending legal review of the compensation plan. See{" "}
        <a href="/terms" className="underline">Terms &amp; Conditions</a>.
      </p>
    </MemberPageShell>
  );
}
