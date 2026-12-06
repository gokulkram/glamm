import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EditMemberForm } from "@/components/admin/edit-member-form";

export default async function EditMemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session) redirect(`/login?callbackUrl=/admin/members/${id}/edit`);
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const member = await prisma.user.findUnique({ where: { id }, include: { profile: true } });
  if (!member) notFound();

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <Link href={`/admin/members/${id}`} className="flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
        <ArrowLeft size={14} />
        {member.name}
      </Link>

      <h1 className="mt-3 text-2xl font-semibold text-navy-900">Edit Member Details</h1>

      <div className="mt-6 max-w-2xl rounded-xl border border-navy-100 bg-white p-6 shadow-sm">
        <EditMemberForm
          userId={id}
          defaultValues={{
            name: member.name,
            email: member.email,
            mobile: member.mobile,
            city: member.profile?.city ?? "",
          }}
        />
      </div>
    </div>
  );
}
