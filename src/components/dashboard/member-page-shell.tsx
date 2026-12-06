import { ChatGallerySidebar } from "@/components/dashboard/chat-gallery-sidebar";
import type { ChatContact } from "@/lib/chat";

/**
 * Shared "Welcome back" banner + 2-column (content / Chat Gallery) layout
 * used by every in-shell member page (Products, Level Chart, Tree Levels,
 * ...) so they stay visually consistent without re-deriving the banner and
 * sidebar wiring on each page.
 */
export function MemberPageShell({
  name,
  memberId,
  isMember,
  level,
  teamContacts,
  children,
}: {
  name: string | null | undefined;
  memberId: string;
  isMember: boolean;
  level: number | null;
  teamContacts: ChatContact[];
  children: React.ReactNode;
}) {
  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-navy-900 via-indigo-800 to-purple-800 px-6 py-8 text-white shadow-sm sm:px-8">
        <h1 className="text-2xl font-semibold">Welcome back, {(name ?? "there").split(" ")[0]}</h1>
        <p className="mt-1 text-sm text-white/80">
          {memberId} · {isMember ? `Level ${level ?? "-"} of 10` : "Customer account"}
        </p>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
        {/* min-w-0: wide content (tab strips, tables) scrolls inside the column instead of stretching the page. */}
        <div className="min-w-0">{children}</div>
        {isMember && <ChatGallerySidebar contacts={teamContacts} />}
      </div>
    </div>
  );
}
