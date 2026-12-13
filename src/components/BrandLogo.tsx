import Link from "next/link";
import { Radio } from "lucide-react";

export function BrandLogo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 shrink-0">
      <span
        className="w-7 h-7 rounded-lg flex items-center justify-center border"
        style={{
          backgroundColor: "var(--card-2)",
          borderColor: "var(--border-2)",
          color: "var(--primary)",
        }}
      >
        <Radio className="w-4 h-4" strokeWidth={1.5} />
      </span>
      <span
        className="text-base font-semibold tracking-tight"
        style={{ color: "var(--fg)" }}
      >
        RISX-SMS
      </span>
    </Link>
  );
}
