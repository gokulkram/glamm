import Link from "next/link";

export function Footer() {
  return (
    <footer
      className="border-t-2 border-transparent bg-navy-950 text-navy-100"
      style={{ borderImage: "linear-gradient(to right, #4f46e5, #7e22ce, #dfa932) 1" }}
    >
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="inline-block rounded-lg bg-white p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo.png" alt="Digital Product Hub" className="h-9 w-auto" />
          </div>
          <p className="mt-2 text-sm text-navy-300">
            E-books, guides, templates and digital tools. Prices shown in INR (₹).
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold text-white">Company</p>
          <ul className="mt-3 space-y-2 text-sm text-navy-300">
            <li><Link href="/#how-it-works" className="hover:text-white">Purchase</Link></li>
            <li><Link href="/gallery" className="hover:text-white">Gallery</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
            <li><Link href="/plan-benefits" className="hover:text-white">Plans</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-white">Legal</p>
          <ul className="mt-3 space-y-2 text-sm text-navy-300">
            <li><Link href="/terms" className="hover:text-white">Terms &amp; Conditions</Link></li>
            <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/refund-policy" className="hover:text-white">Refund Policy</Link></li>
            <li><Link href="/refund-policy" className="hover:text-white">Cancellation Policy</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-white">Account</p>
          <ul className="mt-3 space-y-2 text-sm text-navy-300">
            <li><Link href="/login" className="hover:text-white">Member login</Link></li>
            <li><Link href="/register/direct" className="hover:text-white">Create an account</Link></li>
            <li><Link href="/contact" className="hover:text-white">Support</Link></li>
            <li><Link href="/#faq" className="hover:text-white">FAQ</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-navy-900 px-4 py-4 text-center text-xs text-navy-400 sm:px-6">
        © {new Date().getFullYear()} Digital Product Hub. All rights reserved.
      </div>
    </footer>
  );
}
