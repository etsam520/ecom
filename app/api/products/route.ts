import { NextResponse } from "next/server";
import {
  PRODUCT_PAGE_SIZE,
  listPublicProducts,
  toProductCardData,
  type ProductListFilters,
} from "@/lib/products";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const SORT_VALUES = new Set<NonNullable<ProductListFilters["sort"]>>([
  "featured",
  "name-asc",
  "newest",
  "moq-asc",
  "lead-asc",
]);

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const sortParam = params.get("sort") ?? "";
  const sort = SORT_VALUES.has(sortParam as NonNullable<ProductListFilters["sort"]>)
    ? (sortParam as NonNullable<ProductListFilters["sort"]>)
    : "featured";
  const page = Math.max(1, Math.trunc(Number(params.get("page"))) || 1);

  try {
    const result = await listPublicProducts({
      search: (params.get("q") ?? "").trim().slice(0, 200),
      category: (params.get("category") ?? "").trim().slice(0, 120),
      brand: (params.get("brand") ?? "").trim().slice(0, 120),
      sort,
      page,
      pageSize: PRODUCT_PAGE_SIZE,
    });

    return NextResponse.json(
      {
        ok: true,
        items: result.items.map(toProductCardData),
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: result.totalPages,
      },
      { headers: NO_STORE },
    );
  } catch (error) {
    console.error("Failed to load products:", error);
    return NextResponse.json(
      { ok: false, error: "Products could not be loaded right now. Please try again." },
      { status: 500, headers: NO_STORE },
    );
  }
}
