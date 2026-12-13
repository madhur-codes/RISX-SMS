import Link from "next/link";
import { BrandLogo } from "./BrandLogo";

export function SiteFooter() {
  return (
    <footer
      className="border-t mt-auto"
      style={{ backgroundColor: "var(--bg-alt)", borderColor: "var(--border)" }}
    >
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <BrandLogo href="/" />
          <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
            Virtual phone numbers for instant OTP verification across 180+ countries and 2,900+
            supported services.
          </p>
        </div>

        <div>
          <h3 className="font-medium text-sm mb-3" style={{ color: "var(--fg)" }}>
            Product
          </h3>
          <ul className="space-y-2 text-sm" style={{ color: "var(--muted)" }}>
            <li>
              <Link href="/dashboard" className="hover:text-[var(--fg)] transition-colors">
                Dashboard
              </Link>
            </li>
            <li>
              <Link href="/docs" className="hover:text-[var(--fg)] transition-colors">
                API documentation
              </Link>
            </li>
            <li>
              <Link href="/faq" className="hover:text-[var(--fg)] transition-colors">
                Help center
              </Link>
            </li>
            <li>
              <Link href="/earn" className="hover:text-[var(--fg)] transition-colors">
                Earn with us
              </Link>
            </li>
            <li>
              <Link href="/affiliate" className="hover:text-[var(--fg)] transition-colors">
                Affiliate program
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-medium text-sm mb-3" style={{ color: "var(--fg)" }}>
            Support
          </h3>
          <ul className="space-y-2 text-sm" style={{ color: "var(--muted)" }}>
            <li>
              <Link href="/contact" className="hover:text-[var(--fg)] transition-colors">
                Contact us
              </Link>
            </li>
            <li>Telegram: @RISXSMS_Support</li>
            <li>Email: support@risxsms.pro</li>
          </ul>
        </div>

        <div>
          <h3 className="font-medium text-sm mb-3" style={{ color: "var(--fg)" }}>
            Legal
          </h3>
          <ul className="space-y-2 text-sm" style={{ color: "var(--muted)" }}>
            <li>
              <Link href="/privacy-policy" className="hover:text-[var(--fg)] transition-colors">
                Privacy policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-[var(--fg)] transition-colors">
                Terms of service
              </Link>
            </li>
            <li>
              <Link href="/refund-policy" className="hover:text-[var(--fg)] transition-colors">
                Refund policy
              </Link>
            </li>
            <li>
              <Link href="/cookie-policy" className="hover:text-[var(--fg)] transition-colors">
                Cookie policy
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div
        className="border-t py-5 px-6 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs"
        style={{ borderColor: "var(--border)", color: "var(--muted)" }}
      >
        <span>© 2026 RISX-SMS</span>
        <span>Automated OTP routing &amp; webhook delivery</span>
      </div>
    </footer>
  );
}
