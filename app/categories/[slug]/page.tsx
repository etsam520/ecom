import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CategoryThumbnail, { CategoryIcon } from "@/components/CategoryThumbnail";
import DealerCard from "@/components/DealerCard";
import JsonLd from "@/components/JsonLd";
import Pagination from "@/components/Pagination";
import ProductCard from "@/components/ProductCard";
import RequirementForm from "@/components/RequirementForm";
import { getSessionUser } from "@/lib/auth";
import { findCategoryRecord } from "@/lib/categories";
import { COUNTRIES } from "@/lib/catalog";
import { toPublicDealer } from "@/lib/dealers";
import { dealersForCategory } from "@/lib/matching";
import { listPublicProducts } from "@/lib/products";
import {
  NOINDEX_ROBOTS,
  breadcrumbLd,
  buildOpenGraph,
  buildTwitter,
  itemListLd,
  jsonLdGraph,
  ogImageUrl,
  webPageLd,
} from "@/lib/seo";
import { MAX_INQUIRY_DEALERS, site } from "@/lib/site";

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const dynamic = "force-dynamic";

function pageFromSearch(sp: Record<string, string | string[] | undefined>): number {
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  return Math.max(1, Number(raw) || 1);
}

function categoryPath(slug: string, page: number): string {
  return page > 1 ? `/categories/${slug}?page=${page}` : `/categories/${slug}`;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await findCategoryRecord(slug);
  if (!category) return { title: "Category not found", robots: NOINDEX_ROBOTS };
  const page = pageFromSearch(await searchParams);
  const path = categoryPath(category.slug, page);
  const title = page > 1 ? `${category.name} products — page ${page}` : `${category.name} products`;
  const image = {
    url: ogImageUrl({ kind: "category", title: category.name, subtitle: category.tagline }),
    alt: `${category.name} — ${category.tagline} on ${site.name}`,
  };
  return {
    title,
    description: category.description,
    alternates: { canonical: path },
    openGraph: buildOpenGraph({ title, description: category.description, path, image }),
    twitter: buildTwitter({ title, description: category.description, image }),
  };
}

export default async function CategoryDetailPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { slug } = await params;
  const category = await findCategoryRecord(slug);
  if (!category) notFound();

  const page = pageFromSearch(await searchParams);
  const path = categoryPath(category.slug, page);

  const [result, matched, user] = await Promise.all([
    listPublicProducts({ category: category.slug, page, pageSize: 12, sort: "featured" }),
    dealersForCategory(category.slug, { limit: 6 }),
    getSessionUser(),
  ]);
  const dealers = matched.map((match) => toPublicDealer(match.dealer));
  const defaultCountry =
    user && (COUNTRIES as readonly string[]).includes(user.country) ? user.country : "";

  return (
    <div>
      <JsonLd
        data={jsonLdGraph(
          webPageLd({
            path,
            name: `${category.name} products`,
            description: category.description,
            type: "CollectionPage",
          }),
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Categories", path: "/categories" },
            { name: category.name, path: categoryPath(category.slug, page) },
          ]),
          ...(result.items.length > 0
            ? [
                itemListLd({
                  idPath: path,
                  name: `${category.name} products`,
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
      <section className="border-b border-rule bg-white">
        <div className="container-x grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-soft">
              <Link href="/" className="hover:text-ink">Home</Link>
              <span aria-hidden="true">/</span>
              <Link href="/categories" className="hover:text-ink">Categories</Link>
              <span aria-hidden="true">/</span>
              <span className="text-ink">{category.name}</span>
            </nav>
            <span className="kicker mt-4">{category.tagline}</span>
            <div className="mt-3 flex items-center gap-3">
              <CategoryIcon category={category} size="lg" />
              <h1 className="display text-[clamp(28px,3.8vw,46px)]">{category.name}</h1>
            </div>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-soft">{category.description}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href={`/products?category=${category.slug}`} className="btn btn-primary">
                Filter in product catalog
              </Link>
              <Link
                href={`/dealers?category=${category.slug}`}
                className="btn btn-outline"
              >
                Dealers in this category
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft">
              <span>
                <strong className="text-ink">{result.total}</strong>{" "}
                {result.total === 1 ? "product" : "products"}
              </span>
              <span>
                <strong className="text-ink">{dealers.length}+</strong> matching dealers
              </span>
              <span>
                Up to <strong className="text-ink">{MAX_INQUIRY_DEALERS}</strong> dealers notified per inquiry
              </span>
            </div>
          </div>
          <CategoryThumbnail
            category={category}
            className="hidden h-56 w-full border border-rule lg:block"
            eager
          />
        </div>
      </section>

      <div className="container-x py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="kicker">Products</span>
            <h2 className="display mt-2 text-[clamp(24px,2.6vw,34px)]">
              {category.name} ready for inquiry
            </h2>
          </div>
          <Link href={`/products?category=${category.slug}`} className="btn btn-outline btn-sm">
            All {category.name} products →
          </Link>
        </div>

        {result.items.length === 0 ? (
          <div className="mt-6">
            <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
              <h3 className="text-lg font-semibold text-ink">No products listed in this category yet</h3>
              <p className="max-w-md text-sm text-ink-soft">
                Our catalog team is adding products here, and dealers stock more than we publish.
                Describe what you need below and matching dealers can still quote it.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/categories" className="btn btn-outline btn-sm">
                  Browse other categories
                </Link>
                <Link href={`/products?category=${category.slug}`} className="btn btn-ghost btn-sm">
                  Search product catalog
                </Link>
              </div>
            </div>
            <div
              id="requirement"
              className="card mx-auto mt-6 max-w-2xl scroll-mt-24 p-5 sm:p-6"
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
              <RequirementForm
                user={
                  user
                    ? { name: user.name, role: user.role, company: user.company }
                    : null
                }
                countries={[...COUNTRIES]}
                defaultCountry={defaultCountry}
                nextPath={`/categories/${category.slug}`}
                categorySlug={category.slug}
                contextKey={`category:${category.slug}`}
              />
            </div>
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {result.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border border-rule bg-white px-5 py-4">
              <p className="text-sm text-ink-soft">
                Can’t find the exact {category.name.toLowerCase()} product you need? Describe your
                requirement and matching dealers can still quote it.
              </p>
              <Link
                href={`/products?category=${category.slug}#requirement`}
                className="link-ember shrink-0 text-sm font-semibold"
              >
                Post a requirement →
              </Link>
            </div>
          </>
        )}

        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          basePath={`/categories/${category.slug}`}
        />

        {dealers.length > 0 && (
          <section className="mt-16">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="kicker">Who quotes you</span>
                <h2 className="display mt-2 text-[clamp(24px,2.6vw,34px)]">
                  Dealers supplying {category.name}
                </h2>
                <p className="lead mt-2 max-w-2xl">
                  Send an inquiry with any product from this category and these dealers can quote
                  you. Prime Dealers are notified first.
                </p>
              </div>
              <Link href={`/dealers?category=${category.slug}`} className="btn btn-outline btn-sm">
                Full dealer list
              </Link>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {dealers.map((dealer) => (
                <DealerCard key={dealer.id} dealer={dealer} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
