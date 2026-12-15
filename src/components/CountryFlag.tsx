"use client";

import { useState } from "react";
import Image from "next/image";
import { Globe } from "lucide-react";
import { resolveCountryIso2 } from "@/lib/country-flags";

export function CountryFlag({
  countryCode,
  countryName,
  size = 20,
}: {
  countryCode?: string | null;
  countryName?: string | null;
  size?: number;
}) {
  const iso2 = resolveCountryIso2(countryCode, countryName);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const width = size;
  const height = Math.round(size * 0.75);
  const src = iso2 ? `https://flagcdn.com/w40/${iso2}.png` : "";

  if (!src || failedSrc === src) {
    return (
      <span
        className="inline-flex items-center justify-center rounded border shrink-0"
        style={{
          width,
          height,
          backgroundColor: "var(--card)",
          borderColor: "var(--border)",
          color: "var(--muted)",
        }}
        aria-hidden="true"
      >
        <Globe className="w-3 h-3" strokeWidth={1.5} />
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center justify-center rounded-[3px] overflow-hidden border shrink-0"
      style={{
        width,
        height,
        borderColor: "var(--border)",
        backgroundColor: "var(--card)",
      }}
    >
      <Image
        src={src}
        alt={countryName || "Country flag"}
        width={width}
        height={height}
        unoptimized
        loading="lazy"
        decoding="async"
        onError={() => setFailedSrc(src)}
        className="w-full h-full object-cover"
      />
    </span>
  );
}
