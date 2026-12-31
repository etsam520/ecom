import Link from "next/link";
import type { CatalogFacets, ProductListFilters } from "@/lib/products";

export type ProductSortValue = NonNullable<ProductListFilters["sort"]>;

export const SORT_OPTIONS: { value: ProductSortValue; label: string }[] = [
  { value: "featured", label: "Featured first" },
  { value: "name-asc", label: "Name (A–Z)" },
  { value: "newest", label: "Newest first" },
  { value: "moq-asc", label: "Lowest minimum order" },
  { value: "lead-asc", label: "Shortest lead time" },
];

export default function ProductFiltersPanel({
  categories,
  brands,
  q,
  category,
  brand,
  sort,
  hasFilters,
  idPrefix = "product",
}: {
  categories: CatalogFacets["categories"];
  brands: CatalogFacets["brands"];
  q: string;
  category: string;
  brand: string;
  sort: ProductSortValue;
  hasFilters: boolean;
  idPrefix?: string;
}) {
  return (
    <>
      <form method="GET" action="/products" className="card flex flex-col gap-4 p-5">
        <div>
          <label className="label" htmlFor={`${idPrefix}-search`}>
            Search products
          </label>
          <input
            id={`${idPrefix}-search`}
            name="q"
            type="search"
            defaultValue={q}
            placeholder="e.g. servo motor, steel plate…"
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor={`${idPrefix}-category`}>
            Category
          </label>
          <select
            id={`${idPrefix}-category`}
            name="category"
            defaultValue={category}
            className="select"
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name} ({item.count})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor={`${idPrefix}-brand`}>
            Brand
          </label>
          <select
            id={`${idPrefix}-brand`}
            name="brand"
            defaultValue={brand}
            className="select"
          >
            <option value="">All brands</option>
            {brands.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name} ({item.count})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor={`${idPrefix}-sort`}>
            Sort by
          </label>
          <select
            id={`${idPrefix}-sort`}
            name="sort"
            defaultValue={sort}
            className="select"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button type="submit" className="btn btn-primary flex-1">
            Apply filters
          </button>
          {hasFilters && (
            <Link href="/products" className="btn btn-ghost">
              Clear
            </Link>
          )}
        </div>
      </form>

      <div className="card mt-5 p-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">
          Browse categories
        </p>
        <ul className="mt-3 flex flex-col gap-1">
          {categories.map((item) => (
            <li key={item.slug}>
              <Link
                href={`/products?category=${item.slug}`}
                className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${
                  category === item.slug
                    ? "bg-mist font-semibold text-ink"
                    : "text-ink/85 hover:bg-mist"
                }`}
              >
                <span>{item.name}</span>
                <span className="text-xs text-ink-soft">{item.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
