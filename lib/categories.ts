import type { Category as PrismaCategory, Prisma } from "@prisma/client";
import {
  CATALOG_CATEGORIES,
  normalizeArtKey,
  normalizeTerm,
  type ArtKey,
} from "@/lib/catalog";
import { parseStringList } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export class CategoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CategoryError";
  }
}

export type CategoryRecord = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  tags: string[];
  thumbnailUrl: string;
  iconUrl: string;
  art: ArtKey;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type CategoryMatchInfo = {
  slug: string;
  name: string;
  tags: string[];
};

export type CategoryInput = {
  name: string;
  slug?: string;
  tagline?: string;
  description?: string;
  tags?: string[];
  thumbnailUrl?: string;
  iconUrl?: string;
  art?: string;
  sortOrder?: number | string | null;
  isActive?: boolean;
};

function toCategoryRecord(row: PrismaCategory): CategoryRecord {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    tags: parseStringList(row.tags),
    thumbnailUrl: row.thumbnailUrl,
    iconUrl: row.iconUrl,
    art: normalizeArtKey(row.art),
    sortOrder: row.sortOrder,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

const CATEGORY_ORDER: Prisma.CategoryOrderByWithRelationInput[] = [
  { sortOrder: "asc" },
  { name: "asc" },
];

export async function listCategories(): Promise<CategoryRecord[]> {
  const rows = await prisma.category.findMany({ orderBy: CATEGORY_ORDER });
  return rows.map(toCategoryRecord);
}

export async function listActiveCategories(): Promise<CategoryRecord[]> {
  const rows = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: CATEGORY_ORDER,
  });
  return rows.map(toCategoryRecord);
}

export async function getCategoryById(id: string): Promise<CategoryRecord | null> {
  const row = await prisma.category.findUnique({ where: { id } });
  return row ? toCategoryRecord(row) : null;
}

export async function listCategoriesWithCounts(): Promise<(CategoryRecord & { productCount: number })[]> {
  const [categories, grouped] = await Promise.all([
    listCategories(),
    prisma.product.groupBy({ by: ["categorySlug"], _count: { _all: true } }),
  ]);
  const counts = new Map(grouped.map((row) => [row.categorySlug, row._count._all]));
  return categories.map((category) => ({
    ...category,
    productCount: counts.get(category.slug) ?? 0,
  }));
}

export function resolveCategory<T extends { slug: string; name: string }>(
  value: string | null | undefined,
  categories: T[],
): T | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const lowered = trimmed.toLowerCase();
  const bySlug = categories.find((category) => category.slug.toLowerCase() === lowered);
  if (bySlug) return bySlug;
  const normalized = normalizeTerm(trimmed);
  if (!normalized) return null;
  return (
    categories.find((category) => normalizeTerm(category.name) === normalized) ??
    categories.find((category) => normalizeTerm(category.slug) === normalized) ??
    null
  );
}

export async function findCategoryRecord(value: string | null | undefined): Promise<CategoryRecord | null> {
  if (!value || !value.trim()) return null;
  const categories = await listCategories();
  return resolveCategory(value, categories);
}

export async function findActiveCategory(value: string | null | undefined): Promise<CategoryRecord | null> {
  if (!value || !value.trim()) return null;
  const categories = await listActiveCategories();
  return resolveCategory(value, categories);
}

function categorySlugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
    .replace(/-+$/g, "");
}

async function generateUniqueCategorySlug(base: string, excludeId?: string): Promise<string> {
  const root = categorySlugify(base) || `category-${Date.now()}`;
  let candidate = root;
  for (let i = 2; i < 100; i += 1) {
    const found = await prisma.category.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!found || found.id === excludeId) return candidate;
    candidate = `${root}-${i}`;
  }
  return `${root}-${Date.now()}`;
}

function cleanAssetUrl(value: string | undefined, label: string): string {
  const url = (value ?? "").trim();
  if (!url) return "";
  if (url.length > 2048) throw new CategoryError(`${label} must be 2048 characters or fewer.`);
  if (/[\s<>"']/.test(url) || !(/^https?:\/\/[^\s]+$/i.test(url) || /^\/(?!\/)[^\s]*$/.test(url))) {
    throw new CategoryError(`${label} must be a full http(s) link or a site path starting with /.`);
  }
  return url;
}

function normalizeCategoryInput(input: CategoryInput) {
  const name = (input.name ?? "").trim();
  if (!name) throw new CategoryError("Category name is required.");
  if (name.length > 120) throw new CategoryError("Category name must be 120 characters or fewer.");

  const tagline = (input.tagline ?? "").trim().slice(0, 200);
  const description = (input.description ?? "").trim();
  if (description.length > 20000) throw new CategoryError("Description is too long.");

  const tags = [
    ...new Set(
      (input.tags ?? [])
        .map((tag) => tag.trim().slice(0, 80))
        .filter(Boolean),
    ),
  ].slice(0, 40);

  const thumbnailUrl = cleanAssetUrl(input.thumbnailUrl, "Thumbnail");
  const iconUrl = cleanAssetUrl(input.iconUrl, "Icon link");
  const art = normalizeArtKey(input.art);

  let sortOrder: number | null = null;
  if (input.sortOrder !== undefined && input.sortOrder !== null && String(input.sortOrder).trim() !== "") {
    const parsed = Number(input.sortOrder);
    if (!Number.isFinite(parsed)) throw new CategoryError("Display order must be a number.");
    sortOrder = Math.max(0, Math.min(9999, Math.trunc(parsed)));
  }

  return {
    name,
    tagline,
    description,
    tags,
    thumbnailUrl,
    iconUrl,
    art,
    sortOrder,
    isActive: input.isActive !== false,
  };
}

export function parseCategoryTagsText(text: string): string[] {
  return [
    ...new Set(
      text
        .split(/[,\n]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ];
}

export async function createCategory(input: CategoryInput): Promise<CategoryRecord> {
  const data = normalizeCategoryInput(input);
  const slug = await generateUniqueCategorySlug(input.slug?.trim() ? input.slug : data.name);
  const tags = data.tags.length > 0 ? data.tags : [data.name, slug];
  let sortOrder = data.sortOrder;
  if (sortOrder === null) {
    const last = await prisma.category.aggregate({ _max: { sortOrder: true } });
    sortOrder = (last._max.sortOrder ?? -1) + 1;
  }
  const row = await prisma.category.create({
    data: {
      slug,
      name: data.name,
      tagline: data.tagline,
      description: data.description,
      tags: tags as Prisma.InputJsonValue,
      thumbnailUrl: data.thumbnailUrl,
      iconUrl: data.iconUrl,
      art: data.art,
      sortOrder,
      isActive: data.isActive,
    },
  });
  return toCategoryRecord(row);
}

export async function updateCategory(id: string, input: CategoryInput): Promise<CategoryRecord> {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw new CategoryError("Category not found.");
  const data = normalizeCategoryInput(input);
  const slug = input.slug?.trim() ? await generateUniqueCategorySlug(input.slug, id) : existing.slug;
  const tags = data.tags.length > 0 ? data.tags : [data.name, slug];
  const sortOrder = data.sortOrder === null ? existing.sortOrder : data.sortOrder;
  const previousName = existing.name;
  const previousSlug = existing.slug;

  const row = await prisma.$transaction(async (tx) => {
    const updated = await tx.category.update({
      where: { id },
      data: {
        slug,
        name: data.name,
        tagline: data.tagline,
        description: data.description,
        tags: tags as Prisma.InputJsonValue,
        thumbnailUrl: data.thumbnailUrl,
        iconUrl: data.iconUrl,
        art: data.art,
        sortOrder,
        isActive: data.isActive,
      },
    });

    if (previousSlug !== slug || previousName !== data.name) {
      await tx.product.updateMany({
        where: { categorySlug: previousSlug },
        data: { categorySlug: slug, category: data.name },
      });
    }

    if (previousName !== data.name) {
      const dealers = await tx.dealer.findMany({ select: { id: true, categories: true } });
      for (const dealer of dealers) {
        const current = parseStringList(dealer.categories);
        if (!current.includes(previousName)) continue;
        const next = [...new Set(current.map((name) => (name === previousName ? data.name : name)))];
        await tx.dealer.update({
          where: { id: dealer.id },
          data: { categories: next as Prisma.InputJsonValue },
        });
      }
    }

    return updated;
  });

  return toCategoryRecord(row);
}

export async function deleteCategory(id: string): Promise<void> {
  const existing = await prisma.category.findUnique({
    where: { id },
    select: { id: true, slug: true, name: true },
  });
  if (!existing) throw new CategoryError("Category not found.");
  const productCount = await prisma.product.count({ where: { categorySlug: existing.slug } });
  if (productCount > 0) {
    throw new CategoryError(
      `${existing.name} still has ${productCount} product${productCount === 1 ? "" : "s"}. Move ${productCount === 1 ? "it" : "them"} to another category before deleting.`,
    );
  }
  await prisma.category.delete({ where: { id } });
}

export async function ensureDefaultCategories(): Promise<number> {
  const result = await prisma.category.createMany({
    data: CATALOG_CATEGORIES.map((category, index) => ({
      slug: category.slug,
      name: category.name,
      tagline: category.tagline,
      description: category.description,
      tags: category.tags as Prisma.InputJsonValue,
      thumbnailUrl: "",
      iconUrl: "",
      art: category.art,
      sortOrder: index,
      isActive: true,
    })),
    skipDuplicates: true,
  });
  return result.count;
}
