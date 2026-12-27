"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/dealers", label: "Dealers", exact: false },
  { href: "/admin/products", label: "Products", exact: false },
  { href: "/admin/categories", label: "Categories", exact: false },
  { href: "/admin/files", label: "Files", exact: false },
  { href: "/admin/inquiries", label: "Inquiries", exact: false },
  { href: "/admin/sync", label: "Dealer sync", exact: false },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav
      className="order-3 flex w-full items-center gap-1 overflow-x-auto [scrollbar-width:none] lg:order-2 lg:w-auto lg:flex-1 lg:overflow-visible [&::-webkit-scrollbar]:hidden"
      aria-label="Admin console"
    >
      {TABS.map((tab) => {
        const active = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
              active
                ? "bg-white text-ink shadow-[0_1px_2px_rgba(0,0,0,0.25)]"
                : "text-white/65 hover:bg-white/10 hover:text-white"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
