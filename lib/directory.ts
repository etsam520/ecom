import { toPublicDealer, type PublicDealer } from "@/lib/dealers";
import { listCategories, resolveCategory } from "@/lib/categories";
import { scoreDealerForProducts } from "@/lib/matching";
import { prisma } from "@/lib/prisma";
import { ensureFreshDealerSync } from "@/lib/sync";

export type DealerDirectoryFilters = {
  q?: string;
  category?: string;
  tier?: "prime" | "all";
};

export type DealerDirectoryResult = {
  dealers: PublicDealer[];
  total: number;
  primeCount: number;
  activeTotal: number;
  categoryName: string | null;
};

export async function listDirectoryDealers(
  filters: DealerDirectoryFilters = {},
): Promise<DealerDirectoryResult> {
  const [rows, categories] = await Promise.all([
    prisma.dealer.findMany({ where: { isActive: true } }),
    listCategories(),
  ]);
  const category = resolveCategory(filters.category, categories);
  const tokens = (filters.q ?? "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const publicRows = rows.map((row) => ({ row, dealer: toPublicDealer(row) }));

  const filtered = publicRows.filter(({ dealer }) => {
    if (category) {
      const score = scoreDealerForProducts(
        {
          name: dealer.name,
          categories: dealer.categories ?? [],
          brands: dealer.brands ?? [],
        },
        [
          {
            name: category.name,
            category: category.name,
            categorySlug: category.slug,
            brand: "",
            tags: category.tags,
          },
        ],
        categories,
      ).score;
      if (score <= 0) return false;
    }
    if (tokens.length === 0) return true;
    const haystack = [
      dealer.name,
      dealer.companyName,
      dealer.description,
      dealer.address,
      ...(dealer.brands ?? []),
      ...(dealer.categories ?? []),
      ...(dealer.highlights ?? []),
    ]
      .join(" ")
      .toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });

  const sorted = filtered.sort((a, b) => {
    const primeA = a.row.tier === "PRIME" ? 1 : 0;
    const primeB = b.row.tier === "PRIME" ? 1 : 0;
    if (primeA !== primeB) return primeB - primeA;
    if (b.row.ratingAvg !== a.row.ratingAvg) return b.row.ratingAvg - a.row.ratingAvg;
    if (b.row.ratingCount !== a.row.ratingCount) return b.row.ratingCount - a.row.ratingCount;
    return a.row.name.localeCompare(b.row.name);
  });

  const dealers = sorted.map(({ dealer }) => dealer);
  return {
    dealers,
    total: dealers.length,
    primeCount: dealers.filter((dealer) => dealer.isPrime).length,
    activeTotal: rows.length,
    categoryName: category?.name ?? null,
  };
}

export async function getPlatformStats() {
  const [products, activeDealers, primeDealers, reviews, inquiries, quotes] = await Promise.all([
    prisma.product.count({ where: { status: "PUBLISHED" } }),
    prisma.dealer.count({ where: { isActive: true } }),
    prisma.dealer.count({ where: { isActive: true, tier: "PRIME" } }),
    prisma.dealerReview.count(),
    prisma.inquiry.count(),
    prisma.quote.count({ where: { status: { in: ["SUBMITTED", "ACCEPTED"] } } }),
  ]);
  return { products, activeDealers, primeDealers, reviews, inquiries, quotes };
}

export async function getPublicDealerById(id: string): Promise<PublicDealer | null> {
  const row = await prisma.dealer.findFirst({ where: { id, isActive: true } });
  if (!row) return null;
  return toPublicDealer(row);
}

export async function refreshDirectoryIfStale(): Promise<void> {
  await ensureFreshDealerSync();
}
