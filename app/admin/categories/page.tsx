import type { Metadata } from "next";
import Link from "next/link";
import CategoryThumbnail, { CategoryIcon } from "@/components/CategoryThumbnail";
import DeleteCategoryButton from "@/components/admin/DeleteCategoryButton";
import { listCategoriesWithCounts } from "@/lib/categories";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Manage categories",
};

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminCategoriesPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const savedSlug = typeof sp.saved === "string" ? sp.saved : "";
  const justDeleted = sp.deleted === "1";

  const categories = await listCategoriesWithCounts();
  const listedCount = categories.filter((category) => category.isActive).length;
  const hiddenCount = categories.length - listedCount;
  const saved = savedSlug ? categories.find((category) => category.slug === savedSlug) : undefined;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[clamp(26px,3vw,36px)]">Categories</h1>
          <p className="lead mt-2">
            {categories.length} {categories.length === 1 ? "category" : "categories"} ·{" "}
            {listedCount} listed publicly · {hiddenCount} hidden.
          </p>
        </div>
        <Link href="/admin/categories/new" className="btn btn-primary">
          + New category
        </Link>
      </div>

      {savedSlug && (
        <div className="alert alert-success mt-6">
          <strong>Category saved.</strong>{" "}
          <Link href={`/categories/${savedSlug}`} className="font-semibold underline">
            View the public page for {saved?.name ?? savedSlug} →
          </Link>
        </div>
      )}
      {justDeleted && (
        <div className="alert alert-success mt-6">
          <strong>Category deleted.</strong> It no longer appears on the storefront.
        </div>
      )}

      {categories.length === 0 ? (
        <div className="card mt-6 px-6 py-14 text-center">
          <h2 className="text-lg font-semibold text-ink">No categories yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-ink-soft">
            Categories organise the catalogue and decide which dealers are matched to buyer
            inquiries. Create your first category to start listing products.
          </p>
          <div className="mt-4 flex justify-center">
            <Link href="/admin/categories/new" className="btn btn-primary btn-sm">
              + New category
            </Link>
          </div>
        </div>
      ) : (
        <div className="card mt-6 overflow-hidden">
          <div className="table-wrap">
            <table className="data-table min-w-[940px]">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Order</th>
                  <th className="text-right">Products</th>
                  <th>Visibility</th>
                  <th>Updated</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <CategoryThumbnail
                          category={category}
                          className="h-11 w-16 shrink-0 rounded-lg"
                        />
                        <div className="min-w-0">
                          <Link
                            href={`/admin/categories/${category.id}`}
                            className="inline-flex items-center gap-2 font-semibold text-ink hover:underline hover:decoration-1 hover:underline-offset-4"
                          >
                            <CategoryIcon category={category} size="sm" />
                            {category.name}
                          </Link>
                          <p className="mt-0.5 font-mono text-[11px] text-ink-soft">
                            /{category.slug}
                          </p>
                          {category.tagline && (
                            <p className="mt-0.5 text-xs text-ink-soft">{category.tagline}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="text-xs">{category.sortOrder}</td>
                    <td className="text-right text-xs font-semibold text-ink">
                      {category.productCount}
                    </td>
                    <td>
                      <span className={category.isActive ? "badge badge-green" : "badge badge-slate"}>
                        {category.isActive ? "Listed" : "Hidden"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-xs text-ink-soft">
                      {formatDate(category.updatedAt)}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                        <Link
                          href={`/admin/categories/${category.id}`}
                          className="btn btn-outline btn-sm"
                        >
                          Edit
                        </Link>
                        <Link href={`/categories/${category.slug}`} className="btn btn-ghost btn-sm">
                          View
                        </Link>
                        <DeleteCategoryButton
                          categoryId={category.id}
                          categoryName={category.name}
                          productCount={category.productCount}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-rule px-4 py-3 text-xs text-ink-soft">
            Showing all {categories.length} categories. Hidden categories stay reachable by direct
            link but are omitted from menus, filters, sitemap.xml and llms.txt.
          </div>
        </div>
      )}
    </div>
  );
}
