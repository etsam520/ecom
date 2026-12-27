import type { Metadata } from "next";
import Link from "next/link";
import CategoryForm from "@/components/admin/CategoryForm";

export const metadata: Metadata = {
  title: "New category",
};

export default function NewCategoryPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-ink-soft" aria-label="Breadcrumb">
        <Link href="/admin/categories" className="hover:text-ink">
          Categories
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-ink">New category</span>
      </nav>
      <div className="mt-4">
        <h1 className="display text-[clamp(26px,3vw,36px)]">New category</h1>
        <p className="lead mt-2">
          Listed categories appear on the homepage, category index and product filters, and can be
          chosen on products and dealer profiles. Add a thumbnail and icon link to brand the card.
        </p>
      </div>
      <div className="mt-8">
        <CategoryForm />
      </div>
    </div>
  );
}
