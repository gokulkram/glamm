import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Megaphone, FileText, Paperclip } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getAllAnnouncements, AUDIENCE_LABELS } from "@/lib/announcements";
import { getAllReferralAttachments, MAX_REFERRAL_ATTACHMENTS } from "@/lib/referral-attachments";
import { AnnouncementForm } from "@/components/admin/announcement-form";
import { AnnouncementDeleteButton } from "@/components/admin/announcement-delete-button";
import { ReferralAttachmentForm } from "@/components/admin/referral-attachment-form";
import { ReferralAttachmentDeleteButton } from "@/components/admin/referral-attachment-delete-button";

export default async function AdminAnnouncementsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/announcements");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [items, attachments] = await Promise.all([getAllAnnouncements(), getAllReferralAttachments()]);
  const now = Date.now();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
          <Megaphone size={20} />
        </span>
        <div>
          <h1 className="text-2xl font-semibold text-navy-900">Announcements</h1>
          <p className="text-sm text-navy-600">
            Post an image to a specific audience — everyone in it is notified immediately, and it disappears on its
            own once its visible period ends.
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-navy-100 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-navy-900">New announcement</h2>
        <div className="mt-4">
          <AnnouncementForm />
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {items.map((item) => {
          const expired = item.expiresAt.getTime() <= now;
          return (
            <div
              key={item.id}
              className="card-hover flex items-start gap-4 rounded-2xl border border-navy-100 bg-white p-4 shadow-sm hover:border-navy-200"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.imageUrl} alt="" className="h-20 w-28 shrink-0 rounded-xl border border-navy-100 object-cover" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">
                    {AUDIENCE_LABELS[item.audience]}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      expired ? "bg-navy-100 text-navy-500" : "bg-green-100 text-green-700"
                    }`}
                  >
                    {expired ? "Expired" : "Active"}
                  </span>
                </div>
                {item.caption && <p className="mt-1.5 line-clamp-2 text-sm text-navy-700">{item.caption}</p>}
                <p className="mt-1.5 text-xs text-navy-400">
                  Posted by {item.createdBy.name} · {item.createdAt.toLocaleDateString("en-IN")} · expires{" "}
                  {item.expiresAt.toLocaleDateString("en-IN")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <AnnouncementDeleteButton id={item.id} />
              </div>
            </div>
          );
        })}
        {items.length === 0 && (
          <p className="rounded-xl border border-dashed border-navy-200 bg-navy-50/40 p-6 text-center text-sm text-navy-500">
            No announcements yet.
          </p>
        )}
      </div>

      <div className="mt-12 border-t border-navy-100 pt-10">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
            <Paperclip size={20} />
          </span>
          <div>
            <h2 className="text-xl font-semibold text-navy-900">Share Attachments</h2>
            <p className="text-sm text-navy-600">
              Up to {MAX_REFERRAL_ATTACHMENTS} documents members can pick from when sharing their referral link —{" "}
              {attachments.length}/{MAX_REFERRAL_ATTACHMENTS} used.
            </p>
          </div>
        </div>
        <p className="mt-2 text-xs text-navy-400">
          Email/WhatsApp/Telegram share links can&apos;t carry real file attachments, so a picked document is
          included as a titled download link in the shared message.
        </p>

        {attachments.length < MAX_REFERRAL_ATTACHMENTS && (
          <div className="mt-6 rounded-2xl border border-navy-100 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-navy-900">New attachment</h3>
            <div className="mt-4">
              <ReferralAttachmentForm />
            </div>
          </div>
        )}

        <div className="mt-6 space-y-3">
          {attachments.map((item) => (
            <div
              key={item.id}
              className="card-hover flex items-center gap-3 rounded-2xl border border-navy-100 bg-white p-4 shadow-sm hover:border-navy-200"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <FileText size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-navy-900">{item.title}</p>
                <p className="truncate text-xs text-navy-400">
                  {item.fileName} · uploaded by {item.createdBy.name} · {item.createdAt.toLocaleDateString("en-IN")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <ReferralAttachmentDeleteButton id={item.id} />
              </div>
            </div>
          ))}
          {attachments.length === 0 && (
            <p className="rounded-xl border border-dashed border-navy-200 bg-navy-50/40 p-6 text-center text-sm text-navy-500">
              No attachments uploaded yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
