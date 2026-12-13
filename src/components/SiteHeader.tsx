"use client";

import Link from "next/link";
import { Moon, Sun, Menu, X } from "lucide-react";
import { useState } from "react";
import { BrandLogo } from "./BrandLogo";
import { useTheme } from "./ThemeProvider";

export function SiteHeader({ loggedIn = false }: { loggedIn?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md"
      style={{
        backgroundColor: "color-mix(in srgb, var(--bg) 88%, transparent)",
        borderColor: "var(--border)",
      }}
    >
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
        <div className="flex items-center gap-8">
          <BrandLogo href="/" />

          <nav className="hidden md:flex items-center gap-6 text-sm font-normal">
            <Link
              href="/#services"
              className="transition-colors hover:text-[var(--fg)]"
              style={{ color: "var(--muted)" }}
            >
              Pricing
            </Link>
            <Link
              href="/docs"
              className="transition-colors hover:text-[var(--fg)]"
              style={{ color: "var(--muted)" }}
            >
              API
            </Link>
            <Link
              href="/faq"
              className="transition-colors hover:text-[var(--fg)]"
              style={{ color: "var(--muted)" }}
            >
              FAQ
            </Link>
            <Link
              href="/#reviews"
              className="transition-colors hover:text-[var(--fg)]"
              style={{ color: "var(--muted)" }}
            >
              Reviews
            </Link>
            <Link
              href="/affiliate"
              className="transition-colors hover:text-[var(--fg)]"
              style={{ color: "var(--muted)" }}
            >
              Affiliate
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleTheme}
            className="w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--card-2)]"
            style={{
              backgroundColor: "var(--card)",
              borderColor: "var(--border)",
              color: "var(--fg-2)",
            }}
            aria-label="Toggle light/dark mode"
            title="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <Moon className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>

          {loggedIn ? (
            <Link
              href="/dashboard"
              className="risx-btn-primary px-4 h-9 rounded-lg text-sm font-medium inline-flex items-center"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden sm:inline-flex px-2 h-9 items-center text-sm font-normal transition-colors hover:text-[var(--fg)]"
                style={{ color: "var(--fg-2)" }}
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="risx-btn-primary px-4 h-9 rounded-lg text-sm font-medium inline-flex items-center"
              >
                Get started
              </Link>
            </>
          )}

          <button
            onClick={() => setOpen(!open)}
            className="md:hidden w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--card)",
              color: "var(--fg-2)",
            }}
            aria-label="Menu"
          >
            {open ? (
              <X className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <Menu className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {open && (
        <div
          className="md:hidden border-t px-6 py-4 flex flex-col gap-3 text-sm"
          style={{ backgroundColor: "var(--bg)", borderColor: "var(--border)", color: "var(--fg-2)" }}
        >
          <Link href="/#services" onClick={() => setOpen(false)}>
            Pricing
          </Link>
          <Link href="/docs" onClick={() => setOpen(false)}>
            API docs
          </Link>
          <Link href="/faq" onClick={() => setOpen(false)}>
            FAQ
          </Link>
          <Link href="/affiliate" onClick={() => setOpen(false)}>
            Affiliate
          </Link>
          <Link href="/contact" onClick={() => setOpen(false)}>
            Contact
          </Link>
          {!loggedIn && (
            <Link href="/login" onClick={() => setOpen(false)} style={{ color: "var(--fg)" }}>
              Log in
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
