"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ProductCard from "@/components/ProductCard";
import type { ProductCardData } from "@/lib/products";

type ProductFilters = {
  q: string;
  category: string;
  brand: string;
  sort: string;
};

type ProductsResponse =
  | {
      ok: true;
      items: ProductCardData[];
      total: number;
      page: number;
      pageSize: number;
      totalPages: number;
    }
  | { ok: false; error?: string };

export default function InfiniteProductGrid({
  initialItems,
  initialPage,
  initialTotalPages,
  total,
  filters,
}: {
  initialItems: ProductCardData[];
  initialPage: number;
  initialTotalPages: number;
  total: number;
  filters: ProductFilters;
}) {
  const [items, setItems] = useState(initialItems);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingRef = useRef(false);
  const totalPagesRef = useRef(initialTotalPages);
  const { q, category, brand, sort } = filters;

  const loadPage = useCallback(
    async (nextPage: number) => {
      if (loadingRef.current || nextPage > totalPagesRef.current) return;
      loadingRef.current = true;
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        if (q) params.set("q", q);
        if (category) params.set("category", category);
        if (brand) params.set("brand", brand);
        if (sort) params.set("sort", sort);
        params.set("page", String(nextPage));

        const response = await fetch(`/api/products?${params.toString()}`, {
          cache: "no-store",
        });
        const data = (await response.json().catch(() => null)) as ProductsResponse | null;
        if (!response.ok || !data || !data.ok) {
          throw new Error(
            data && !data.ok && data.error
              ? data.error
              : "Products could not be loaded right now. Please try again.",
          );
        }

        setItems((previous) => {
          const seen = new Set(previous.map((item) => item.id));
          const additions = data.items.filter((item) => !seen.has(item.id));
          return additions.length > 0 ? [...previous, ...additions] : previous;
        });
        totalPagesRef.current = data.totalPages;
        setPage(data.page);
        setTotalPages(data.totalPages);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Products could not be loaded right now. Please try again.",
        );
      } finally {
        loadingRef.current = false;
        setLoading(false);
      }
    },
    [q, category, brand, sort],
  );

  useEffect(() => {
    if (page >= totalPages || error) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadPage(page + 1);
        }
      },
      { rootMargin: "360px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [page, totalPages, error, loadPage]);

  const hasMore = page < totalPages;

  return (
    <div className="mt-5">
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-8 flex flex-col items-center gap-3 border border-rule bg-white px-5 py-6 text-center"
        >
          <p className="text-sm text-ink-soft">{error}</p>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => void loadPage(page + 1)}
          >
            Try again
          </button>
        </div>
      )}

      {hasMore && !error && (
        <div ref={sentinelRef} className="mt-7 flex min-h-8 items-center justify-center">
          {loading && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2.5 text-sm text-ink-soft"
            >
              <span
                className="inline-block h-4 w-4 animate-spin border-2 border-rule-strong border-t-ink"
                aria-hidden="true"
              />
              Loading more products…
            </div>
          )}
        </div>
      )}

      {!hasMore && !error && items.length > 0 && (
        <p className="mt-8 border-t border-rule pt-6 text-center text-sm text-ink-soft">
          All {total} {total === 1 ? "product" : "products"} loaded
        </p>
      )}
    </div>
  );
}
