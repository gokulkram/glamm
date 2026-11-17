import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function BackToDashboardLink() {
  return (
    <Link href="/dashboard" className="mb-4 flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-navy-900">
      <ArrowLeft size={14} />
      Back to Dashboard
    </Link>
  );
}
