import { LegalSkeleton } from "@/components/layout/legal-skeleton";

export default function RefundPolicyPage() {
  return (
    <LegalSkeleton
      title="Refund & Cancellation Policy"
      intro="Draft outline — when and how a ₹300 order may be refunded or cancelled."
      sections={[
        "Eligibility window for a refund request (e.g. before a product is downloaded)",
        "How to request a refund (Support Tickets)",
        "Refund method and timeline (processed via Razorpay back to the original payment method)",
        "What happens to download entitlements and tree placement after a refund",
        "Non-refundable scenarios",
        "Member-Created registrations: customer consent and refund rights",
        "Contact for refund disputes — see Grievance Officer on the Terms page",
      ]}
    />
  );
}
