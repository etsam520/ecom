import type { Metadata } from "next";
import Link from "next/link";
import ProductForm from "@/components/admin/ProductForm";
import { listCategories } from "@/lib/categories";

export const metadata: Metadata = {
  title: "New product",
};

export default async function NewProductPage() {
  const categories = await listCategories();
  return (
    <div className="mx-auto max-w-4xl">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-ink-soft" aria-label="Breadcrumb">
        <Link href="/admin/products" className="hover:text-ink">
          Products
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-ink">New product</span>
      </nav>
      <div className="mt-4">
        <h1 className="display text-[clamp(26px,3vw,36px)]">New product</h1>
        <p className="lead mt-2">
          Published products appear in the catalogue immediately and can be added to buyer inquiry
          lists. Choose the category carefully — it drives dealer matching.
        </p>
      </div>
      <div className="mt-8">
        <ProductForm categories={categories.map(({ slug, name, isActive }) => ({ slug, name, isActive }))} />
      </div>
    </div>
  );
}
