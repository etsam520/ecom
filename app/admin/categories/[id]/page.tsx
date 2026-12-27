import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DeleteCategoryButton from "@/components/admin/DeleteCategoryButton";
import CategoryForm, { type CategoryFormInitial } from "@/components/admin/CategoryForm";
import { getCategoryById } from "@/lib/categories";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Edit category",
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditCategoryPage({ params }: PageProps) {
  const { id } = await params;
  const category = await getCategoryById(id);
  if (!category) notFound();

  const productCount = await prisma.product.count({ where: { categorySlug: category.slug } });

  const initial: CategoryFormInitial = {
    id: category.id,
    slug: category.slug,
    name: category.name,
    tagline: category.tagline,
    description: category.description,
    tagsText: category.tags.join(", "),
    thumbnailUrl: category.thumbnailUrl,
    iconUrl: category.iconUrl,
    art: category.art,
    sortOrder: category.sortOrder,
    isActive: category.isActive,
  };

  return (
    <div className="mx-auto max-w-4xl">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-ink-soft" aria-label="Breadcrumb">
        <Link href="/admin/categories" className="hover:text-ink">
          Categories
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate font-semibold text-ink">{category.name}</span>
      </nav>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={category.isActive ? "badge badge-green" : "badge badge-slate"}>
              {category.isActive ? "Listed publicly" : "Hidden"}
            </span>
            <span className="text-xs text-ink-soft">
              Updated {formatDateTime(category.updatedAt)}
            </span>
          </div>
          <h1 className="display mt-3 text-[clamp(26px,3vw,36px)] leading-tight">{category.name}</h1>
          <p className="mt-2 text-sm text-ink-soft">
            <span className="font-mono">/categories/{category.slug}</span> · {productCount}{" "}
            {productCount === 1 ? "product" : "products"} · order {category.sortOrder}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/categories/${category.slug}`} className="btn btn-outline btn-sm">
            View public page →
          </Link>
          <Link href="/admin/categories" className="btn btn-ghost btn-sm">
            ← All categories
          </Link>
        </div>
      </div>

      <div className="mt-8">
        <CategoryForm initial={initial} />
      </div>

      <section className="card mt-10 border-[#f2c4bf] p-5">
        <h2 className="text-sm font-semibold text-ink">Danger zone</h2>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
          A category can only be deleted once no products are assigned to it. Renaming or changing
          the slug updates products and dealer category tags automatically; existing inquiry lines
          keep the wording they were sent with.
        </p>
        <div className="mt-3">
          <DeleteCategoryButton
            categoryId={category.id}
            categoryName={category.name}
            productCount={productCount}
          />
        </div>
      </section>
    </div>
  );
}
