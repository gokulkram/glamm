import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowRight } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isPlaceholderPhoto } from "@/lib/photo-approval";
import { PhotoApprovalActions } from "@/components/admin/photo-approval-actions";
import type { PhotoKind } from "@/app/actions/photo-approval";

type Item = {
  key: string;
  userId: string;
  kind: PhotoKind;
  memberId: string;
  name: string;
  role: string;
  gender: string | null;
  submittedAt: Date;
  currentUrl: string | null;
  newUrl: string;
  isFirstPhoto: boolean;
};

export default async function PhotoApprovalsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/approvals");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [profilePhotos, coverPhotos] = await Promise.all([
    prisma.user.findMany({
      where: { pendingPhotoUrl: { not: null } },
      select: {
        id: true,
        memberId: true,
        name: true,
        role: true,
        photoUrl: true,
        pendingPhotoUrl: true,
        photoSubmittedAt: true,
        createdAt: true,
        profile: { select: { gender: true } },
      },
    }),
    prisma.memberProfile.findMany({
      where: { pendingCoverPhotoUrl: { not: null } },
      select: {
        coverPhotoUrl: true,
        pendingCoverPhotoUrl: true,
        coverPhotoSubmittedAt: true,
        gender: true,
        user: { select: { id: true, memberId: true, name: true, role: true, createdAt: true } },
      },
    }),
  ]);

  const items: Item[] = [
    ...profilePhotos.map((u) => ({
      key: `p-${u.id}`,
      userId: u.id,
      kind: "PROFILE" as const,
      memberId: u.memberId,
      name: u.name,
      role: u.role,
      gender: u.profile?.gender ?? null,
      submittedAt: u.photoSubmittedAt ?? u.createdAt,
      currentUrl: u.photoUrl,
      newUrl: u.pendingPhotoUrl!,
      isFirstPhoto: isPlaceholderPhoto(u.photoUrl),
    })),
    ...coverPhotos.map((p) => ({
      key: `c-${p.user.id}`,
      userId: p.user.id,
      kind: "COVER" as const,
      memberId: p.user.memberId,
      name: p.user.name,
      role: p.user.role,
      gender: p.gender,
      submittedAt: p.coverPhotoSubmittedAt ?? p.user.createdAt,
      currentUrl: p.coverPhotoUrl,
      newUrl: p.pendingCoverPhotoUrl!,
      isFirstPhoto: !p.coverPhotoUrl,
    })),
  ].sort((a, b) => a.submittedAt.getTime() - b.submittedAt.getTime());

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Photo Approval</h1>
      <p className="mt-1 text-sm text-navy-600">
        Photos members upload at registration or change later. Until approved, nobody — not even the member — sees
        the new photo; their profile shows a generic male/female picture or their previous approved photo.
      </p>

      <div className="mt-6 flex flex-wrap gap-2 text-sm">
        <span className="rounded-full bg-amber-100 px-3 py-1 font-medium text-amber-700">{items.length} waiting</span>
        <span className="rounded-full bg-navy-50 px-3 py-1 text-navy-600">
          {items.filter((i) => i.isFirstPhoto).length} new registration(s) · {items.filter((i) => !i.isFirstPhoto).length} change(s)
        </span>
      </div>

      {items.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-navy-200 bg-white p-10 text-center text-sm text-navy-500">
          No photos are waiting for approval.
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <div key={item.key} className="flex flex-col rounded-xl border border-navy-100 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link href={`/admin/members/${item.userId}`} className="flex items-center gap-1 truncate text-sm font-semibold text-navy-900 hover:underline">
                    {item.name} <ArrowRight size={12} className="shrink-0 text-navy-400" />
                  </Link>
                  <p className="text-xs text-navy-500">
                    {item.memberId} · {item.role === "MEMBER" ? "Member" : "Customer"}
                    {item.gender && ` · ${item.gender}`}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                    item.isFirstPhoto ? "bg-indigo-100 text-indigo-700" : "bg-purple-100 text-purple-700"
                  }`}
                >
                  {item.kind === "COVER" ? "Cover" : "Profile"} · {item.isFirstPhoto ? "New" : "Changed"}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <figure>
                  <figcaption className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-navy-400">Showing now</figcaption>
                  {item.currentUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.currentUrl} alt="" className={`w-full rounded-lg border border-navy-100 object-cover ${item.kind === "COVER" ? "aspect-[3/1]" : "aspect-square"}`} />
                  ) : (
                    <div className={`flex w-full items-center justify-center rounded-lg bg-navy-50 text-xs text-navy-400 ${item.kind === "COVER" ? "aspect-[3/1]" : "aspect-square"}`}>None</div>
                  )}
                </figure>
                <figure>
                  <figcaption className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-amber-600">Waiting for approval</figcaption>
                  <a href={item.newUrl} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.newUrl} alt="" className={`w-full rounded-lg border-2 border-amber-300 object-cover ${item.kind === "COVER" ? "aspect-[3/1]" : "aspect-square"}`} />
                  </a>
                </figure>
              </div>

              <p className="mt-3 text-xs text-navy-500">Submitted {item.submittedAt.toLocaleString("en-IN")}</p>
              <div className="mt-3">
                <PhotoApprovalActions userId={item.userId} kind={item.kind} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
