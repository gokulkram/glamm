import { LegalSkeleton } from "@/components/layout/legal-skeleton";
import { GrievanceContact } from "@/components/layout/grievance-contact";

export default function TermsPage() {
  return (
    <>
      <LegalSkeleton
        title="Terms and Conditions"
        intro="Draft outline — the legal terms covering registration, orders, downloads, and referral attribution for Digital Product Hub."
        sections={[
          "Definitions",
          "Eligibility and account registration",
          "The four registration methods and consent requirements",
          "Orders, pricing, and payment (Razorpay, test vs. live mode)",
          "Digital product delivery and download entitlements",
          "Referral links and tree placement — explicitly not a guarantee of income; no reward is paid for registration or recruitment alone",
          "Silver Points and Golden Points — not cash, not withdrawable, disabled pending legal approval",
          "Refunds and cancellations (see Refund & Cancellation Policy)",
          "Account suspension and termination",
          "Limitation of liability",
          "Governing law and jurisdiction",
          "Grievance redressal",
        ]}
      />
      <div className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
        <GrievanceContact />
      </div>
    </>
  );
}
