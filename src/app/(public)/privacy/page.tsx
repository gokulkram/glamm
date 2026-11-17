import { LegalSkeleton } from "@/components/layout/legal-skeleton";

export default function PrivacyPage() {
  return (
    <LegalSkeleton
      title="Privacy Policy"
      intro="Draft outline — how Digital Product Hub collects, uses, stores, and protects personal data."
      sections={[
        "What personal data is collected (name, email, mobile, payment metadata — never full card/bank details, which Razorpay handles directly)",
        "Why it's collected (registration, order fulfillment, referral attribution, support)",
        "How consent is obtained and recorded (registration consent checkbox, timestamped)",
        "Data storage and retention (including order/invoice retention for accounting purposes)",
        "Third parties data is shared with (Razorpay for payments; no data sold to advertisers)",
        "Your rights: access and export your data, request account deletion — see /dashboard/privacy",
        "Cookies and session data",
        "Security measures (password hashing, private file storage, signed download links)",
        "Children's privacy",
        "Changes to this policy",
        "Contact for privacy questions",
      ]}
    />
  );
}
