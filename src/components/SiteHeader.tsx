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
        backgroundColor: "color-mix(in srgb, var(--bg) 85%, transparent)",
        borderColor: "var(--border)",
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <BrandLogo href="/" />

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <Link
            href="/#services"
            className="transition-colors hover:opacity-80"
            style={{ color: "var(--muted)" }}
          >
            Pricing
          </Link>
          <Link
            href="/docs"
            className="transition-colors hover:opacity-80"
            style={{ color: "var(--muted)" }}
          >
            API
          </Link>
          <Link
            href="/faq"
            className="transition-colors hover:opacity-80"
            style={{ color: "var(--muted)" }}
          >
            FAQ
          </Link>
          <Link
            href="/#reviews"
            className="transition-colors hover:opacity-80"
            style={{ color: "var(--muted)" }}
          >
            Reviews
          </Link>
          <Link
            href="/affiliate"
            className="transition-colors hover:opacity-80"
            style={{ color: "var(--muted)" }}
          >
            Affiliate
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            onClick={toggleTheme}
            className="w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer"
            style={{
              backgroundColor: "var(--card)",
              borderColor: "var(--border)",
              color: "var(--fg)",
            }}
            aria-label="Toggle light/dark mode"
            title="Toggle light/dark mode"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {loggedIn ? (
            <Link
              href="/dashboard"
              className="risx-btn-primary px-4 py-2 rounded-lg text-sm font-semibold"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden sm:inline-flex px-4 py-2 rounded-lg text-sm font-semibold border transition-colors"
                style={{
                  backgroundColor: "var(--card)",
                  borderColor: "var(--border)",
                  color: "var(--fg)",
                }}
              >
                Log In
              </Link>
              <Link
                href="/register"
                className="risx-btn-primary px-4 py-2 rounded-lg text-sm font-semibold"
              >
                Sign Up
              </Link>
            </>
          )}

          <button
            onClick={() => setOpen(!open)}
            className="md:hidden w-9 h-9 rounded-lg border flex items-center justify-center"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
            aria-label="Menu"
          >
            {open ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div
          className="md:hidden border-t px-4 py-4 flex flex-col gap-3 text-sm font-medium"
          style={{ backgroundColor: "var(--bg)", borderColor: "var(--border)" }}
        >
          <Link href="/#services" onClick={() => setOpen(false)}>
            Pricing
          </Link>
          <Link href="/docs" onClick={() => setOpen(false)}>
            API Docs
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
            <Link href="/login" onClick={() => setOpen(false)}>
              Log In
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
