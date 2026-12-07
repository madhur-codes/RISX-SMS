import Link from "next/link";
import { Zap } from "lucide-react";

export function BrandLogo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 group shrink-0">
      <span
        className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-lg transition-transform group-hover:scale-105"
        style={{ background: "var(--gradient-btn)" }}
      >
        <Zap className="w-5 h-5 fill-current" />
      </span>
      <span className="text-lg font-extrabold tracking-tight" style={{ color: "var(--fg)" }}>
        RISX<span style={{ color: "var(--primary)" }}>-SMS</span>
      </span>
    </Link>
  );
}
