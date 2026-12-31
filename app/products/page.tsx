import type { Metadata } from "next";
import Link from "next/link";
import InfiniteProductGrid from "@/components/InfiniteProductGrid";
import JsonLd from "@/components/JsonLd";
import MobileProductFilters from "@/components/MobileProductFilters";
import ProductFiltersPanel, { SORT_OPTIONS } from "@/components/ProductFiltersPanel";
import RequirementForm from "@/components/RequirementForm";
import { getSessionUser } from "@/lib/auth";
import { findCategoryRecord } from "@/lib/categories";
import { COUNTRIES } from "@/lib/catalog";
import { truncate } from "@/lib/format";
import {
  PRODUCT_PAGE_SIZE,
  getCatalogFacets,
  listPublicProducts,
  toProductCardData,
  type ProductListFilters,
} from "@/lib/products";
import {
  type Crumb,
  NOINDEX_FOLLOW_ROBOTS,
  breadcrumbLd,
  buildOpenGraph,
  buildTwitter,
  itemListLd,
  jsonLdGraph,
  ogImageUrl,
  webPageLd,
} from "@/lib/seo";
import { MAX_INQUIRY_DEALERS, site } from "@/lib/site";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const DEFAULT_DESCRIPTION =
  "Browse industrial products available for dealer quotes: CNC spares, automation parts, servo drives, PLCs, steel, heavy machinery, material handling and more.";

function buildListPath(filters: { category?: string; brand?: string; page?: number }): string {
  const search = new URLSearchParams();
  if (filters.category) search.set("category", filters.category);
  if (filters.brand) search.set("brand", filters.brand);
  if (filters.page && filters.page > 1) search.set("page", String(filters.page));
  const query = search.toString();
  return query ? `/products?${query}` : "/products";
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const sp = await searchParams;
  const q = first(sp.q).trim();
  const category = await findCategoryRecord(first(sp.category));
  const brand = first(sp.brand).trim();
  const page = Math.max(1, Number(first(sp.page)) || 1);

  const title = q
    ? `Search results for “${truncate(q, 48)}”`
    : category && brand
      ? `${brand} ${category.name} products`
      : category
        ? `${category.name} products`
        : brand
          ? `${brand} products`
          : "Industrial products";
  const description = q
    ? `Products matching “${truncate(q, 60)}” available for dealer quotes on ${site.name}. Add items to your inquiry and receive quotes from up to ${MAX_INQUIRY_DEALERS} matching dealers.`
    : category
      ? `${category.description} Request dealer quotes on ${category.name} from ${site.name} — one inquiry reaches up to ${MAX_INQUIRY_DEALERS} matching dealers.`
      : brand
        ? `Browse ${brand} industrial products on ${site.name} and request dealer quotes. One inquiry reaches up to ${MAX_INQUIRY_DEALERS} matching dealers.`
        : DEFAULT_DESCRIPTION;

  const path = buildListPath({ category: category?.slug, brand, page });
  const image = {
    url: ogImageUrl({
      kind: "page",
      title: title.replace(/^Search results for /, "Search: "),
      subtitle: category?.tagline ?? (brand ? `${brand} products` : site.tagline),
    }),
    alt: `${title} — ${site.name}`,
  };
  const sharePath = q ? `/products?q=${encodeURIComponent(q)}` : path;

  return {
    title,
    description,
    ...(q ? { robots: NOINDEX_FOLLOW_ROBOTS } : { alternates: { canonical: path } }),
    openGraph: buildOpenGraph({ title, description, path: sharePath, image }),
    twitter: buildTwitter({ title, description, image }),
  };
}

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = first(sp.q).trim();
  const category = first(sp.category);
  const brand = first(sp.brand);
  const sortRaw = first(sp.sort);
  const sort = SORT_OPTIONS.some((option) => option.value === sortRaw)
    ? (sortRaw as NonNullable<ProductListFilters["sort"]>)
    : "featured";
  const page = Math.max(1, Number(first(sp.page)) || 1);

  const [facets, result, user] = await Promise.all([
    getCatalogFacets(),
    listPublicProducts({ search: q, category, brand, sort, page, pageSize: PRODUCT_PAGE_SIZE }),
    getSessionUser(),
  ]);

  const hasFilters = Boolean(q || category || brand);
  const openRequirement = hasFilters || first(sp.requirement) === "1";
  const activeCategory = facets.categories.find((item) => item.slug === category);
  const activeFilterCount = [q, category, brand, sort === "featured" ? "" : sort].filter(Boolean).length;
  const filterKey = `${q}|${category}|${brand}|${sort}`;

  const requirementParams = new URLSearchParams();
  if (q) requirementParams.set("q", q);
  if (category) requirementParams.set("category", category);
  if (brand) requirementParams.set("brand", brand);
  if (sort !== "featured") requirementParams.set("sort", sort);
  const requirementQuery = requirementParams.toString();
  const requirementNextPath = requirementQuery ? `/products?${requirementQuery}` : "/products";
  const defaultCountry =
    user && (COUNTRIES as readonly string[]).includes(user.country) ? user.country : "";
  const requirementForm = (
    <RequirementForm
      user={
        user
          ? { name: user.name, role: user.role, company: user.company }
          : null
      }
      countries={[...COUNTRIES]}
      defaultCountry={defaultCountry}
      nextPath={requirementNextPath}
      query={q}
      categorySlug={activeCategory?.slug ?? category}
      contextKey={`${q.toLowerCase()}|${(activeCategory?.slug ?? category).toLowerCase()}|${brand.toLowerCase()}`}
    />
  );

  const listPath = buildListPath({ category: activeCategory?.slug, brand, page });
  const listName = activeCategory
    ? `${activeCategory.name} products`
    : brand
      ? `${brand} products`
      : "Industrial products";
  const crumbs: Crumb[] = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
  ];
  if (activeCategory) {
    crumbs.push({
      name: activeCategory.name,
      path: `/products?category=${activeCategory.slug}`,
    });
  }
  if (brand) crumbs.push({ name: brand, path: buildListPath({ category: activeCategory?.slug, brand }) });
  if (page > 1) crumbs.push({ name: `Page ${page}`, path: listPath });

  return (
    <div className="container-x py-10 sm:py-12">
      <JsonLd
        data={jsonLdGraph(
          webPageLd({
            path: listPath,
            name: listName,
            description: activeCategory?.description ?? DEFAULT_DESCRIPTION,
            type: "CollectionPage",
          }),
          breadcrumbLd(crumbs),
          ...(result.items.length > 0
            ? [
                itemListLd({
                  idPath: listPath,
                  name: listName,
                  totalItems: result.total,
                  items: result.items.map((product) => ({
                    name: product.name,
                    path: `/products/${product.slug}`,
                  })),
                }),
              ]
            : []),
        )}
      />
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-[13px] text-ink-soft">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span aria-hidden="true">/</span>
        {activeCategory || brand ? (
          <Link href="/products" className="hover:text-ink">Products</Link>
        ) : (
          <span className="text-ink">Products</span>
        )}
        {activeCategory && (
          <>
            <span aria-hidden="true">/</span>
            <span className="text-ink">{activeCategory.name}</span>
          </>
        )}
        {brand && (
          <>
            <span aria-hidden="true">/</span>
            <span className="text-ink">{brand}</span>
          </>
        )}
        {page > 1 && (
          <>
            <span aria-hidden="true">/</span>
            <span className="text-ink">Page {page}</span>
          </>
        )}
      </nav>
      <div className="max-w-3xl">
        <span className="kicker">Product catalog</span>
        <h1 className="display mt-3 text-[clamp(28px,3.4vw,42px)]">
          {activeCategory ? (
            activeCategory.name
          ) : (
            <>
              Industrial products,
              <span className="display-sub">quoted by dealers</span>
            </>
          )}
        </h1>
        <p className="lead mt-3">
          {activeCategory
            ? activeCategory.description
            : `Add the products you need to your inquiry list and send one request. We notify up to ${MAX_INQUIRY_DEALERS} matching dealers who will quote you directly.`}
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <ProductFiltersPanel
            categories={facets.categories}
            brands={facets.brands}
            q={q}
            category={category}
            brand={brand}
            sort={sort}
            hasFilters={hasFilters}
          />
        </aside>

        <section className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-soft">
              <strong className="text-ink">{result.total}</strong>{" "}
              {result.total === 1 ? "product" : "products"} available
              {q && (
                <>
                  {" "}for <strong className="text-ink">“{q}”</strong>
                </>
              )}
            </p>
            <div className="flex items-center gap-3">
              <MobileProductFilters activeKey={filterKey} activeCount={activeFilterCount}>
                <ProductFiltersPanel
                  categories={facets.categories}
                  brands={facets.brands}
                  q={q}
                  category={category}
                  brand={brand}
                  sort={sort}
                  hasFilters={hasFilters}
                  idPrefix="mobile-product"
                />
              </MobileProductFilters>
              {hasFilters && (
                <Link href="/products" className="link-ember text-sm">
                  Clear all filters
                </Link>
              )}
            </div>
          </div>

          {hasFilters && result.items.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border border-rule bg-white px-4 py-3 text-[13px] leading-relaxed text-ink-soft">
              <span>
                {q ? (
                  <>
                    Can’t find <strong className="text-ink">“{truncate(q, 60)}”</strong> in these
                    results?
                  </>
                ) : (
                  <>Don’t see the exact product you need?</>
                )}{" "}
                Describe your requirement and matching dealers can still quote it.
              </span>
              <Link href="#requirement" className="link-ember shrink-0 font-semibold">
                Post a requirement →
              </Link>
            </div>
          )}

          {result.items.length === 0 ? (
            <div className="card mt-6 px-6 py-10 sm:px-8 sm:py-12">
              <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
                <span className="font-manrope text-3xl font-bold text-ink-muted">0</span>
                <h2 className="text-xl font-semibold text-ink sm:text-2xl">
                  {q ? <>No products match “{truncate(q, 60)}”</> : "No products match those filters"}
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-ink-soft">
                  Product listings change daily and dealers stock more than we publish. Try a
                  broader search — or describe what you need below and we will send your
                  requirement to matching dealers for quotes.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Link href="/products" className="btn btn-outline btn-sm">
                    Reset filters
                  </Link>
                  <Link href="/categories" className="btn btn-ghost btn-sm">
                    Browse categories
                  </Link>
                </div>
              </div>

              <div
                id="requirement"
                className="card mx-auto mt-8 max-w-2xl scroll-mt-24 p-5 sm:p-6"
              >
                <span className="kicker">Send a requirement instead</span>
                <h3 className="mt-2 text-lg font-semibold text-ink">
                  Can’t find it? Describe it and let dealers quote
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
                  Tell us the part, material or equipment you are after and where it should be
                  delivered. One request reaches up to {MAX_INQUIRY_DEALERS} matching dealers —
                  Prime Dealers first — and their quotes arrive on your inquiry page.
                </p>
                {requirementForm}
              </div>
            </div>
          ) : (
            <>
              <InfiniteProductGrid
                key={`${q}|${category}|${brand}|${sort}|${result.page}`}
                initialItems={result.items.map(toProductCardData)}
                initialPage={result.page}
                initialTotalPages={result.totalPages}
                total={result.total}
                filters={{ q, category, brand, sort }}
              />

              <div id="requirement" className="card mt-8 scroll-mt-24 px-5 py-6 sm:px-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="max-w-2xl">
                    <span className="kicker">Can’t find the exact product?</span>
                    <h2 className="mt-2 text-lg font-semibold text-ink">
                      {q ? (
                        <>Post a requirement for “{truncate(q, 60)}”</>
                      ) : (
                        "Describe your requirement and let dealers quote"
                      )}
                    </h2>
                    <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
                      If the product you need is not listed, describe it here — include quantity,
                      specifications, brand preferences and delivery details. We send it to up to{" "}
                      {MAX_INQUIRY_DEALERS} matching dealers, Prime Dealers first.
                    </p>
                  </div>
                  <span className="badge badge-slate normal-case tracking-normal text-[11px]">
                    Free for buyers
                  </span>
                </div>
                <details className="group mt-4" open={openRequirement}>
                  <summary className="btn btn-outline cursor-pointer list-none select-none [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">Post a requirement with description</span>
                    <span className="hidden group-open:inline">Hide requirement form</span>
                  </summary>
                  <div className="mt-4 border border-rule bg-mist/40 p-5 sm:p-6">
                    {requirementForm}
                  </div>
                </details>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
