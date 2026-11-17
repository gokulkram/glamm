import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import {
  Package,
  PackagePlus,
  List,
  Tags,
  Image as ImageIcon,
  FileUp,
  IndianRupee,
  FileText,
  Eye,
  ShieldCheck,
  TrendingUp,
  Download,
  ArrowRight,
  PackageCheck,
} from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatCard, STAT_COLORS, type StatColor } from "@/components/ui/stat-card";

export default async function DigitalProductManagementPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/products");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const [totalProducts, publishedProducts, totalSales] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { isPublished: true } }),
    prisma.downloadEntitlement.count(),
  ]);

  return (
    <div className="w-full px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="text-2xl font-semibold text-navy-900">Digital Product Management</h1>
      <p className="mt-1 text-sm text-navy-600">
        Create, edit, and track every digital product in the catalogue.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard icon={Package} label="Total products" value={totalProducts} color="purple" href="/admin/products/all" />
        <StatCard icon={PackageCheck} label="Published products" value={publishedProducts} color="teal" href="/admin/products/all?published=true" />
        <StatCard icon={TrendingUp} label="Total sales" value={totalSales} color="green" href="/admin/products/sales-history" />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <HubCard href="/admin/products/new" icon={PackagePlus} color="blue" title="Add New Product" description="Create a product with its file, cover image, and price." />
        <HubCard href="/admin/products/all" icon={List} color="purple" title="All Products" description="Browse, edit, and publish every product." />
        <HubCard href="/admin/categories" icon={Tags} color="teal" title="Product Categories" description="Organize the catalogue into browsable categories." />
        <HubCard href="/admin/products/all" icon={ImageIcon} color="pink" title="Product Images" description="Upload or change a product's cover image from its edit page." />
        <HubCard href="/admin/products/all" icon={FileUp} color="amber" title="Product PDF / E-book Upload" description="Attach or replace a product's digital file from its edit page." />
        <HubCard href="/admin/products/all" icon={IndianRupee} color="green" title="Product Price Management" description="Set or update a product's price from its edit page." />
        <HubCard href="/admin/products/all" icon={FileText} color="indigo" title="Product Description" description="Edit a product's description from its edit page." />
        <HubCard href="/admin/products/all" icon={Eye} color="blue" title="Product Availability" description="Publish or unpublish a product, instantly or from its edit page." />
        <HubCard href="/admin/products/download-permissions" icon={ShieldCheck} color="rose" title="Download Permission" description="Set how many times each buyer may download their product." />
        <HubCard href="/admin/products/sales-history" icon={TrendingUp} color="teal" title="Product Sales History" description="Every completed product purchase, newest first." />
        <HubCard href="/admin/products/download-history" icon={Download} color="purple" title="Download History" description="Every individual file download, newest first." />
      </div>
    </div>
  );
}

function HubCard({
  href,
  icon: Icon,
  color,
  title,
  description,
}: {
  href: string;
  icon: typeof Package;
  color: StatColor;
  title: string;
  description: string;
}) {
  const c = STAT_COLORS[color];
  return (
    <Link
      href={href}
      className="card-hover group flex items-start gap-3 rounded-xl border border-navy-100 bg-white p-5 shadow-sm hover:border-navy-200"
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${c.icon}`}>
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="flex items-center gap-1 text-sm font-semibold text-navy-900">
          {title}
          <ArrowRight size={14} className="text-navy-400 transition-transform group-hover:translate-x-0.5" />
        </h3>
        <p className="mt-1 text-xs text-navy-500">{description}</p>
      </div>
    </Link>
  );
}
