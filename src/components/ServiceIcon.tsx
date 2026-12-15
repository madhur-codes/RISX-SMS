"use client";

import { useState } from "react";
import Image from "next/image";
import { Smartphone } from "lucide-react";
import { getFallbackColor, resolveServiceDomain } from "@/lib/service-icons";

export function ServiceIcon({
  code,
  name,
  size = 28,
}: {
  code: string;
  name?: string;
  size?: number;
}) {
  const domain = resolveServiceDomain(code, name);
  const src = domain ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64` : "";
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const accent = getFallbackColor(code || name || "app");
  const imgSize = Math.max(16, Math.round(size * 0.64));

  if (!src || failedSrc === src) {
    const label = (name || code || "").trim().slice(0, 2).toUpperCase();
    return (
      <span
        className="rounded-md border inline-flex items-center justify-center font-mono text-[11px] font-medium shrink-0"
        style={{
          width: size,
          height: size,
          backgroundColor: `color-mix(in srgb, ${accent} 14%, var(--card))`,
          borderColor: `color-mix(in srgb, ${accent} 32%, var(--border))`,
          color: accent,
        }}
        aria-hidden="true"
      >
        {label ? label : <Smartphone className="w-3.5 h-3.5" strokeWidth={1.5} />}
      </span>
    );
  }

  return (
    <span
      className="rounded-md border inline-flex items-center justify-center shrink-0 overflow-hidden"
      style={{
        width: size,
        height: size,
        backgroundColor: "var(--card)",
        borderColor: "var(--border)",
      }}
    >
      <Image
        src={src}
        alt={name || code}
        width={imgSize}
        height={imgSize}
        unoptimized
        loading="lazy"
        decoding="async"
        onError={() => setFailedSrc(src)}
        className="object-contain rounded-[3px]"
      />
    </span>
  );
}
