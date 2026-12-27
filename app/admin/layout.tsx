import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { logoutAction } from "@/app/actions/auth";
import AdminNav from "@/components/admin/AdminNav";
import FilePickerProvider from "@/components/admin/FilePickerProvider";
import { requireRole } from "@/lib/auth";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  robots: NOINDEX_ROBOTS,
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireRole("ADMIN", "/admin");

  return (
    <FilePickerProvider>
      <div className="flex min-h-screen flex-col bg-mist/40">
        <header className="sticky top-0 z-40 border-b border-white/10 bg-ink text-white shadow-[0_12px_30px_-24px_rgba(23,34,46,0.9)]">
          <div className="container-x">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 py-3.5">
              <Link
                href="/admin"
                className="flex shrink-0 items-center gap-2.5"
                aria-label="Admin console overview"
              >
                <span
                  className="grid h-9 w-9 place-items-center rounded-xl bg-ember text-white shadow-[0_8px_20px_-10px_rgba(236,116,10,0.9)]"
                  aria-hidden="true"
                >
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" />
                    <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
                    <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
                    <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" />
                  </svg>
                </span>
                <span className="leading-tight">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-white/50">
                    FirmExpo Ecom
                  </span>
                  <span className="block text-[15px] font-semibold leading-snug">Admin console</span>
                </span>
              </Link>

              <AdminNav />

              <div className="order-2 ml-auto flex shrink-0 items-center gap-1.5 lg:order-last lg:ml-0">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/80 transition-colors hover:border-white/35 hover:bg-white/10 hover:text-white"
                >
                  Buyer site
                  <span aria-hidden="true">↗</span>
                </Link>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    Sign out
                  </button>
                </form>
              </div>
            </div>
          </div>
        </header>
        <div className="container-x flex-1 py-8 sm:py-10">{children}</div>
      </div>
    </FilePickerProvider>
  );
}
