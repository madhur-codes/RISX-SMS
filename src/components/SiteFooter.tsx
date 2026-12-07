import Link from "next/link";
import { BrandLogo } from "./BrandLogo";

export function SiteFooter() {
  return (
    <footer
      className="border-t mt-auto"
      style={{ backgroundColor: "var(--bg-alt)", borderColor: "var(--border)" }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <BrandLogo href="/" />
          <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
            Cheapest virtual numbers for instant OTP verification across 180+ countries and 2,900+
            supported services.
          </p>
        </div>

        <div>
          <h3 className="font-semibold text-sm mb-3">Product</h3>
          <ul className="space-y-2 text-sm" style={{ color: "var(--muted)" }}>
            <li>
              <Link href="/dashboard" className="hover:underline">
                Dashboard
              </Link>
            </li>
            <li>
              <Link href="/docs" className="hover:underline">
                API Documentation
              </Link>
            </li>
            <li>
              <Link href="/faq" className="hover:underline">
                FAQ & Help Center
              </Link>
            </li>
            <li>
              <Link href="/earn" className="hover:underline">
                Earn with us
              </Link>
            </li>
            <li>
              <Link href="/affiliate" className="hover:underline">
                Affiliate Program
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-sm mb-3">Support</h3>
          <ul className="space-y-2 text-sm" style={{ color: "var(--muted)" }}>
            <li>
              <Link href="/contact" className="hover:underline">
                Contact Us
              </Link>
            </li>
            <li>Telegram: @RISXSMS_Support</li>
            <li>WhatsApp: +91 9000000000</li>
            <li>Email: support@risxsms.pro</li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-sm mb-3">Legal</h3>
          <ul className="space-y-2 text-sm" style={{ color: "var(--muted)" }}>
            <li>
              <Link href="/privacy-policy" className="hover:underline">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:underline">
                Terms of Service
              </Link>
            </li>
            <li>
              <Link href="/refund-policy" className="hover:underline">
                Refund Policy
              </Link>
            </li>
            <li>
              <Link href="/cookie-policy" className="hover:underline">
                Cookie Policy
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div
        className="border-t py-5 text-center text-xs"
        style={{ borderColor: "var(--border)", color: "var(--muted)" }}
      >
        © 2026 RISX-SMS. All rights reserved.
      </div>
    </footer>
  );
}
