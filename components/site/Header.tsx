"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logoutAction } from "@/app/actions/auth";
import { useBasket } from "@/components/providers/BasketProvider";
import type { SessionUser } from "@/lib/auth";

const NAV_LINKS = [
  { href: "/products", label: "Products" },
  { href: "/categories", label: "Categories" },
  // { href: "/dealers", label: "Dealers" },
  { href: "/how-it-works", label: "How it works" },
];

const ROLE_LINKS: Record<string, { href: string; label: string }> = {
  BUYER: { href: "/account", label: "My inquiries" },
  // DEALER: { href: "/dealer", label: "Dealer portal" },
  ADMIN: { href: "/admin", label: "Admin" },
};

function BasketIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

function CountBadge({ count, inverted = false }: { count: number; inverted?: boolean }) {
  const tone =
    count > 0
      ? inverted
        ? "bg-white text-ink"
        : "bg-ink text-white"
      : inverted
        ? "bg-white/15 text-white"
        : "bg-mist text-ink-soft";
  return (
    <span className={`inline-flex h-5 min-w-5 items-center justify-center px-1.5 text-[11px] font-bold ${tone}`}>
      {count}
    </span>
  );
}

export default function Header({ user }: { user: SessionUser | null }) {
  const pathname = usePathname();
  const { count } = useBasket();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const roleLink = user ? ROLE_LINKS[user.role] ?? ROLE_LINKS.BUYER : null;
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 border-b border-rule bg-white/95 backdrop-blur-md">
      <div className="container-x flex h-[72px] items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2" aria-label="FirmExpo Ecom home">
            <img src="/svg/logo.svg" alt="FirmExpo" width={84} height={47} className="h-[40px] w-auto" />
            <span className="bg-ink px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.16em] text-white">
              Ecom
            </span>
          </Link>
          <nav className="hidden items-center gap-5 lg:flex" aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`border-b-2 px-0.5 py-2 text-sm font-medium transition-colors ${
                  isActive(link.href)
                    ? "border-ink text-ink"
                    : "border-transparent text-ink-soft hover:border-rule-strong hover:text-ink"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          <Link
            href="/basket"
            className={`inline-flex items-center gap-2 border px-3 py-2 text-sm font-semibold transition-colors ${
              isActive("/basket")
                ? "border-ink bg-ink text-white"
                : "border-rule bg-white text-ink hover:border-ink"
            }`}
            aria-label={`Inquiry list, ${count} item${count === 1 ? "" : "s"}`}
          >
            <BasketIcon />
            <span>Inquiry list</span>
            <CountBadge count={count} inverted={isActive("/basket")} />
          </Link>

          {user && roleLink ? (
            <>
              <Link
                href={roleLink.href}
                className={`px-3 py-2 text-sm font-semibold transition-colors ${
                  isActive(roleLink.href.split("/").slice(0, 2).join("/"))
                    ? "bg-mist text-ink"
                    : "text-ink hover:bg-mist"
                }`}
              >
                {roleLink.label}
              </Link>
              <form action={logoutAction}>
                <button type="submit" className="btn btn-ghost btn-sm">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">
                Sign in
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm">
                Post an inquiry
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center border border-rule bg-white text-ink lg:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label="Toggle navigation menu"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? (
              <>
                <path d="M6 6l12 12" />
                <path d="M18 6 6 18" />
              </>
            ) : (
              <>
                <path d="M4 7h16" />
                <path d="M4 12h16" />
                <path d="M4 17h16" />
              </>
            )}
          </svg>
        </button>
      </div>

      {open && (
        <div id="mobile-menu" className="border-t border-rule bg-white lg:hidden">
          <div className="container-x flex flex-col gap-1 py-4">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`border-l-2 px-3 py-2.5 text-sm font-semibold ${
                  isActive(link.href)
                    ? "border-ink bg-mist text-ink"
                    : "border-transparent text-ink hover:bg-mist"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/basket"
              className="flex items-center justify-between px-3 py-2.5 text-sm font-semibold text-ink hover:bg-mist"
            >
              <span className="inline-flex items-center gap-2">
                <BasketIcon /> Inquiry list
              </span>
              <CountBadge count={count} />
            </Link>
            <div className="mt-3 flex flex-col gap-2 border-t border-rule pt-3">
              {user && roleLink ? (
                <>
                  <Link href={roleLink.href} className="btn btn-dark w-full">
                    {roleLink.label}
                  </Link>
                  <p className="text-center text-xs text-ink-soft">
                    Signed in as {user.name} · {user.email}
                  </p>
                  <form action={logoutAction}>
                    <button type="submit" className="btn btn-outline w-full">
                      Sign out
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/login" className="btn btn-outline w-full">
                    Sign in
                  </Link>
                  <Link href="/register" className="btn btn-primary w-full">
                    Post an inquiry
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
