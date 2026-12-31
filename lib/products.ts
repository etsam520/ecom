import type { Prisma, Product, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ArtKey } from "@/lib/catalog";
import { findCategoryRecord, listActiveCategories } from "@/lib/categories";
import { parseJsonObject, parseStringList } from "@/lib/format";
import {
  PRODUCT_IMAGE_LIMIT,
  isAllowedMediaUrl,
  isHttpMediaUrl,
  normalizeProductImages,
} from "@/lib/product-media";

export class ProductError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProductError";
  }
}

export type ProductInput = {
  name: string;
  slug?: string;
  categorySlug: string;
  brand?: string;
  shortDescription?: string;
  description: string;
  specs?: Record<string, string>;
  tags?: string[];
  imageUrl?: string;
  images?: string[];
  videoUrl?: string;
  moq?: number;
  unit?: string;
  leadTimeDays?: number;
  featured?: boolean;
  status?: ProductStatus;
};

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

export function productSpecs(product: Pick<Product, "specs">): [string, string][] {
  return Object.entries(parseJsonObject(product.specs));
}

export function productTags(product: Pick<Product, "tags">): string[] {
  return parseStringList(product.tags);
}

export function productImages(product: {
  images?: unknown;
  imageUrl?: string | null;
}): string[] {
  return normalizeProductImages(parseStringList(product.images), product.imageUrl);
}

export function productVideoUrl(product: { videoUrl?: string | null }): string {
  const value = (product.videoUrl ?? "").trim();
  return value && isHttpMediaUrl(value) ? value : "";
}

export const PRODUCT_PAGE_SIZE = 9;

export type ProductCardData = Pick<
  Product,
  | "id"
  | "slug"
  | "name"
  | "category"
  | "categorySlug"
  | "brand"
  | "shortDescription"
  | "description"
  | "imageUrl"
  | "moq"
  | "unit"
  | "leadTimeDays"
  | "featured"
>;

export function toProductCardData(product: Product): ProductCardData {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    category: product.category,
    categorySlug: product.categorySlug,
    brand: product.brand,
    shortDescription: product.shortDescription,
    description: product.description,
    imageUrl: product.imageUrl,
    moq: product.moq,
    unit: product.unit,
    leadTimeDays: product.leadTimeDays,
    featured: product.featured,
  };
}

export type ProductListFilters = {
  search?: string;
  category?: string;
  brand?: string;
  sort?: "featured" | "name-asc" | "newest" | "moq-asc" | "lead-asc";
  page?: number;
  pageSize?: number;
};

export async function listPublicProducts(filters: ProductListFilters = {}) {
  const pageSize = Math.max(1, Math.min(48, filters.pageSize ?? PRODUCT_PAGE_SIZE));
  const category = await findCategoryRecord(filters.category);
  const where: Prisma.ProductWhereInput = {
    status: "PUBLISHED",
    ...(category ? { categorySlug: category.slug } : {}),
    ...(filters.brand ? { brand: filters.brand } : {}),
  };

  const search = (filters.search ?? "").trim().toLowerCase();
  const tokens = search.split(/\s+/).filter(Boolean);

  let candidates = await prisma.product.findMany({
    where,
    orderBy: [{ featured: "desc" }, { name: "asc" }],
  });

  if (tokens.length > 0) {
    candidates = candidates.filter((product) => {
      const haystack = [
        product.name,
        product.brand,
        product.category,
        product.shortDescription,
        product.description,
        productTags(product).join(" "),
        productSpecs(product)
          .map(([key, value]) => `${key} ${value}`)
          .join(" "),
      ]
        .join(" ")
        .toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }

  const sort = filters.sort ?? "featured";
  candidates.sort((a, b) => {
    if (sort === "name-asc") return a.name.localeCompare(b.name);
    if (sort === "newest") return b.createdAt.getTime() - a.createdAt.getTime();
    if (sort === "moq-asc") return a.moq - b.moq || a.name.localeCompare(b.name);
    if (sort === "lead-asc") return a.leadTimeDays - b.leadTimeDays || a.name.localeCompare(b.name);
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  const total = candidates.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.max(1, Math.min(totalPages, filters.page ?? 1));
  const items = candidates.slice((page - 1) * pageSize, page * pageSize);

  return { items, total, page, pageSize, totalPages };
}

export async function getFeaturedProducts(limit = 4): Promise<Product[]> {
  return prisma.product.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    take: limit,
  });
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  return prisma.product.findUnique({ where: { slug } });
}

export async function getRelatedProducts(categorySlug: string, excludeId: string, limit = 4): Promise<Product[]> {
  return prisma.product.findMany({
    where: { status: "PUBLISHED", categorySlug, id: { not: excludeId } },
    orderBy: [{ featured: "desc" }, { name: "asc" }],
    take: limit,
  });
}

export type CatalogFacets = {
  categories: {
    slug: string;
    name: string;
    tagline: string;
    description: string;
    art: ArtKey;
    thumbnailUrl: string;
    iconUrl: string;
    count: number;
    displayOrder: number;
  }[];
  brands: { name: string; count: number }[];
  totalProducts: number;
  totalBrands: number;
};

export async function getCatalogFacets(): Promise<CatalogFacets> {
  const [products, activeCategories] = await Promise.all([
    prisma.product.findMany({
      where: { status: "PUBLISHED" },
      select: { categorySlug: true, brand: true },
    }),
    listActiveCategories(),
  ]);

  const categoryCounts = new Map<string, number>();
  const brandCounts = new Map<string, number>();
  for (const product of products) {
    categoryCounts.set(product.categorySlug, (categoryCounts.get(product.categorySlug) ?? 0) + 1);
    if (product.brand) {
      const key = product.brand.trim();
      if (key) brandCounts.set(key, (brandCounts.get(key) ?? 0) + 1);
    }
  }

  const categories = activeCategories.map((category) => ({
    slug: category.slug,
    name: category.name,
    tagline: category.tagline,
    description: category.description,
    art: category.art,
    thumbnailUrl: category.thumbnailUrl,
    iconUrl: category.iconUrl,
    count: categoryCounts.get(category.slug) ?? 0,
    displayOrder: category.sortOrder,
  }));

  const brands = [...brandCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return {
    categories,
    brands,
    totalProducts: products.length,
    totalBrands: brands.length,
  };
}

export async function listAllProducts() {
  return prisma.product.findMany({
    orderBy: [{ updatedAt: "desc" }],
    include: { _count: { select: { inquiryItems: true } } },
  });
}

export async function getProductById(id: string): Promise<Product | null> {
  return prisma.product.findUnique({ where: { id } });
}

async function normalizeProductInput(input: ProductInput) {
  const name = (input.name ?? "").trim();
  if (!name) throw new ProductError("Product name is required.");
  if (name.length > 200) throw new ProductError("Product name must be 200 characters or fewer.");

  const category = await findCategoryRecord(input.categorySlug);
  if (!category) throw new ProductError("Choose a valid category.");

  const description = (input.description ?? "").trim();
  if (!description) throw new ProductError("Description is required.");
  if (description.length > 20000) throw new ProductError("Description is too long.");

  const shortDescription = (input.shortDescription ?? "").trim().slice(0, 500);
  const brand = (input.brand ?? "").trim().slice(0, 120);

  const rawImages = input.images !== undefined ? input.images : input.imageUrl ? [input.imageUrl] : [];
  const requestedImages: string[] = [];
  for (const value of rawImages) {
    if (typeof value !== "string") continue;
    const trimmed = value.trim();
    if (!trimmed) continue;
    if (!isAllowedMediaUrl(trimmed)) {
      throw new ProductError("Each image must be a valid image URL or uploaded file path.");
    }
    if (!requestedImages.includes(trimmed)) requestedImages.push(trimmed);
  }
  if (requestedImages.length > PRODUCT_IMAGE_LIMIT) {
    throw new ProductError(`Add up to ${PRODUCT_IMAGE_LIMIT} product images.`);
  }
  const images = requestedImages;
  const imageUrl = images[0] ?? "";

  let videoUrl = (input.videoUrl ?? "").trim();
  if (videoUrl) {
    if (videoUrl.length > 2048) {
      throw new ProductError("The video link must be 2048 characters or fewer.");
    }
    if (!isHttpMediaUrl(videoUrl)) {
      throw new ProductError("The video link must be a valid http(s) URL.");
    }
    videoUrl = videoUrl.slice(0, 2048);
  }

  const moq = Number.isFinite(Number(input.moq)) ? Math.max(1, Math.trunc(Number(input.moq))) : 1;
  const leadTimeDays = Number.isFinite(Number(input.leadTimeDays))
    ? Math.max(0, Math.min(3650, Math.trunc(Number(input.leadTimeDays))))
    : 14;
  const unit = (input.unit ?? "").trim().slice(0, 40) || "units";

  const specs: Record<string, string> = {};
  for (const [key, value] of Object.entries(input.specs ?? {})) {
    const cleanKey = key.trim().slice(0, 80);
    const cleanValue = String(value ?? "").trim().slice(0, 400);
    if (cleanKey && cleanValue) specs[cleanKey] = cleanValue;
  }

  const tags = [
    ...new Set(
      (input.tags ?? [])
        .map((tag) => tag.trim().slice(0, 80))
        .filter(Boolean),
    ),
  ].slice(0, 30);

  const status: ProductStatus = input.status === "DRAFT" ? "DRAFT" : "PUBLISHED";

  return {
    name,
    category: category.name,
    categorySlug: category.slug,
    brand,
    shortDescription,
    description,
    specs,
    tags,
    imageUrl,
    images,
    videoUrl,
    moq,
    unit,
    leadTimeDays,
    featured: Boolean(input.featured),
    status,
  };
}

async function generateUniqueSlug(base: string, excludeId?: string): Promise<string> {
  const root = slugify(base) || `product-${Date.now()}`;
  let candidate = root;
  for (let i = 2; i < 100; i += 1) {
    const found = await prisma.product.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!found || found.id === excludeId) return candidate;
    candidate = `${root}-${i}`;
  }
  return `${root}-${Date.now()}`;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const data = await normalizeProductInput(input);
  const slug = input.slug?.trim() ? await generateUniqueSlug(input.slug) : await generateUniqueSlug(data.name);
  return prisma.product.create({
    data: {
      ...data,
      slug,
      specs: data.specs as Prisma.InputJsonValue,
      tags: data.tags as Prisma.InputJsonValue,
      images: data.images as Prisma.InputJsonValue,
    },
  });
}

export async function updateProduct(id: string, input: ProductInput): Promise<Product> {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw new ProductError("Product not found.");
  const data = await normalizeProductInput(input);
  const slug = input.slug?.trim()
    ? await generateUniqueSlug(input.slug, id)
    : existing.slug;
  return prisma.product.update({
    where: { id },
    data: {
      ...data,
      slug,
      specs: data.specs as Prisma.InputJsonValue,
      tags: data.tags as Prisma.InputJsonValue,
      images: data.images as Prisma.InputJsonValue,
    },
  });
}

export async function deleteProduct(id: string): Promise<void> {
  const existing = await prisma.product.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new ProductError("Product not found.");
  await prisma.product.delete({ where: { id } });
}

export function parseSpecsText(text: string): Record<string, string> {
  const specs: Record<string, string> = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const index = line.indexOf(":");
    if (index <= 0) continue;
    const key = line.slice(0, index).trim();
    const value = line.slice(index + 1).trim();
    if (key && value) specs[key] = value;
  }
  return specs;
}

export function specsToText(specs: unknown): string {
  return Object.entries(parseJsonObject(specs))
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");
}

export function parseTagsText(text: string): string[] {
  return [
    ...new Set(
      text
        .split(/[,\n]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ];
}

