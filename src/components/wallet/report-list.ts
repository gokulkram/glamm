export const WALLET_REPORTS = [
  { slug: "summary", title: "Wallet Summary", info: "All wallet balances" },
  { slug: "credits", title: "Wallet Credit Report", info: "All credits" },
  { slug: "debits", title: "Wallet Debit Report", info: "All debits" },
  { slug: "withdrawals", title: "Withdrawal Report", info: "Withdrawal requests" },
  { slug: "payouts", title: "Payout History", info: "Payments received" },
  { slug: "payment-gateway", title: "Payment Gateway Report", info: "Online payment transactions" },
  { slug: "tds", title: "Tax / TDS Report", info: "Tax deductions" },
  { slug: "invoices", title: "Invoice Report", info: "Payment invoices" },
] as const;

export type WalletReportSlug = (typeof WALLET_REPORTS)[number]["slug"];
