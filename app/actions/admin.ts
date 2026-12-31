"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { syncDealers } from "@/lib/sync";
import { formBool, formString, type ActionState } from "@/lib/action-state";
import {
  DEALER_VISIBILITY_FIELDS,
  normalizeVisibility,
  visibilityOverridesFor,
  type DealerVisibility,
} from "@/lib/catalog";
import {
  createCategory,
  deleteCategory,
  parseCategoryTagsText,
  updateCategory,
  type CategoryInput,
} from "@/lib/categories";
import {
  createProduct,
  deleteProduct,
  parseSpecsText,
  parseTagsText,
  updateProduct,
  type ProductInput,
} from "@/lib/products";

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;
  console.error(fallback, error);
  return fallback;
}

async function requireAdmin() {
  const user = await getSessionUser();
  return user && user.role === "ADMIN" ? user : null;
}

export async function setDealerTierAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await requireAdmin())) return { ok: false, error: "Admin access required." };
  const dealerId = formString(formData, "dealerId");
  const tier = formString(formData, "tier") === "PRIME" ? "PRIME" : "STANDARD";
  if (!dealerId) return { ok: false, error: "Dealer not found." };

  const { prisma } = await import("@/lib/prisma");
  try {
    const existing = await prisma.dealer.findUnique({ where: { id: dealerId }, select: { name: true, primeSince: true } });
    if (!existing) return { ok: false, error: "Dealer not found." };
    await prisma.dealer.update({
      where: { id: dealerId },
      data: {
        tier,
        primeSince: tier === "PRIME" ? (existing.primeSince ?? new Date()) : null,
      },
    });
    revalidatePath("/admin/dealers");
    revalidatePath("/dealers");
    revalidatePath(`/dealers/${dealerId}`);
    return {
      ok: true,
      message: `${existing.name} is now ${tier === "PRIME" ? "a Prime Dealer" : "a standard Listed Dealer"}.`,
      stamp: Date.now(),
    };
  } catch (error) {
    return { ok: false, error: errorMessage(error, "Could not update dealer tier.") };
  }
}

export async function setDealerActiveAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await requireAdmin())) return { ok: false, error: "Admin access required." };
  const dealerId = formString(formData, "dealerId");
  const active = formBool(formData, "active");
  if (!dealerId) return { ok: false, error: "Dealer not found." };

  const { prisma } = await import("@/lib/prisma");
  try {
    const existing = await prisma.dealer.findUnique({ where: { id: dealerId }, select: { name: true } });
    if (!existing) return { ok: false, error: "Dealer not found." };
    await prisma.dealer.update({ where: { id: dealerId }, data: { isActive: active } });
    revalidatePath("/admin/dealers");
    revalidatePath("/dealers");
    revalidatePath(`/dealers/${dealerId}`);
    return {
      ok: true,
      message: `${existing.name} is now ${active ? "active and receiving quote requests" : "inactive (hidden from buyers and excluded from matching)"}.`,
      stamp: Date.now(),
    };
  } catch (error) {
    return { ok: false, error: errorMessage(error, "Could not update dealer status.") };
  }
}

function revalidateDealerPaths(dealerId: string) {
  revalidatePath("/admin/dealers");
  revalidatePath(`/admin/dealers/${dealerId}`);
  revalidatePath("/dealers");
  revalidatePath(`/dealers/${dealerId}`);
  revalidatePath("/dealer/profile");
}

export async function saveDealerVisibilityAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await requireAdmin())) return { ok: false, error: "Admin access required." };
  const dealerId = formString(formData, "dealerId");
  if (!dealerId) return { ok: false, error: "Dealer not found." };

  const { prisma } = await import("@/lib/prisma");
  try {
    const existing = await prisma.dealer.findUnique({
      where: { id: dealerId },
      select: { name: true, visibility: true },
    });
    if (!existing) return { ok: false, error: "Dealer not found." };

    const base = normalizeVisibility(existing.visibility);
    const next = {} as DealerVisibility;
    for (const field of DEALER_VISIBILITY_FIELDS) {
      next[field] = formBool(formData, `vis_${field}`);
    }
    const overrides = visibilityOverridesFor(base, next);

    await prisma.dealer.update({
      where: { id: dealerId },
      data: {
        adminVisibility: overrides
          ? (overrides as Prisma.InputJsonValue)
          : Prisma.DbNull,
      },
    });
    revalidateDealerPaths(dealerId);

    const hiddenCount = DEALER_VISIBILITY_FIELDS.filter((field) => !next[field]).length;
    return {
      ok: true,
      message: `${existing.name} visibility saved — ${DEALER_VISIBILITY_FIELDS.length - hiddenCount} of ${DEALER_VISIBILITY_FIELDS.length} profile fields shown to buyers${hiddenCount > 0 ? `, ${hiddenCount} hidden` : ""}.`,
      stamp: Date.now(),
    };
  } catch (error) {
    return { ok: false, error: errorMessage(error, "Could not update dealer visibility.") };
  }
}

export async function resetDealerVisibilityAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await requireAdmin())) return { ok: false, error: "Admin access required." };
  const dealerId = formString(formData, "dealerId");
  if (!dealerId) return { ok: false, error: "Dealer not found." };

  const { prisma } = await import("@/lib/prisma");
  try {
    const existing = await prisma.dealer.findUnique({ where: { id: dealerId }, select: { name: true } });
    if (!existing) return { ok: false, error: "Dealer not found." };
    await prisma.dealer.update({
      where: { id: dealerId },
      data: { adminVisibility: Prisma.DbNull },
    });
    revalidateDealerPaths(dealerId);
    return {
      ok: true,
      message: `${existing.name} visibility now follows the synced / dealer settings.`,
      stamp: Date.now(),
    };
  } catch (error) {
    return { ok: false, error: errorMessage(error, "Could not reset dealer visibility.") };
  }
}

function productInputFromForm(formData: FormData): ProductInput {
  const images = formData
    .getAll("images")
    .filter((value): value is string => typeof value === "string");
  return {
    name: formString(formData, "name"),
    slug: formString(formData, "slug") || undefined,
    categorySlug: formString(formData, "categorySlug"),
    brand: formString(formData, "brand"),
    shortDescription: formString(formData, "shortDescription"),
    description: formString(formData, "description"),
    specs: parseSpecsText(formString(formData, "specsText")),
    tags: parseTagsText(formString(formData, "tagsText")),
    images,
    videoUrl: formString(formData, "videoUrl"),
    moq: Number(formString(formData, "moq")) || 1,
    unit: formString(formData, "unit"),
    leadTimeDays: Number(formString(formData, "leadTimeDays")),
    featured: formBool(formData, "featured"),
    status: formString(formData, "status") === "DRAFT" ? "DRAFT" : "PUBLISHED",
  };
}

export async function saveProductAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await requireAdmin())) return { ok: false, error: "Admin access required." };
  const id = formString(formData, "id");
  const input = productInputFromForm(formData);

  try {
    const product = id ? await updateProduct(id, input) : await createProduct(input);
    revalidatePath("/admin/products");
    revalidatePath("/products");
    revalidatePath(`/products/${product.slug}`);
    revalidatePath("/");
    redirect(`/admin/products?saved=${encodeURIComponent(product.slug)}`);
  } catch (error) {
    if (error instanceof Error && error.message === "NEXT_REDIRECT") throw error;
    const digest = (error as { digest?: string } | null)?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw error;
    return { ok: false, error: errorMessage(error, "Could not save the product.") };
  }
}

export async function deleteProductAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await requireAdmin())) return { ok: false, error: "Admin access required." };
  const id = formString(formData, "id");
  if (!id) return { ok: false, error: "Product not found." };
  try {
    await deleteProduct(id);
    revalidatePath("/admin/products");
    revalidatePath("/products");
    revalidatePath("/");
    return { ok: true, message: "Product deleted.", stamp: Date.now() };
  } catch (error) {
    return { ok: false, error: errorMessage(error, "Could not delete the product.") };
  }
}

function categoryInputFromForm(formData: FormData): CategoryInput {
  return {
    name: formString(formData, "name"),
    slug: formString(formData, "slug"),
    tagline: formString(formData, "tagline"),
    description: formString(formData, "description"),
    tags: parseCategoryTagsText(formString(formData, "tags")),
    thumbnailUrl: formString(formData, "thumbnailUrl"),
    iconUrl: formString(formData, "iconUrl"),
    art: formString(formData, "art"),
    sortOrder: formString(formData, "sortOrder"),
    isActive: formBool(formData, "isActive"),
  };
}

export async function saveCategoryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await requireAdmin())) return { ok: false, error: "Admin access required." };
  const id = formString(formData, "id");
  const input = categoryInputFromForm(formData);

  try {
    const category = id ? await updateCategory(id, input) : await createCategory(input);
    revalidatePath("/", "layout");
    revalidatePath("/admin/categories");
    redirect(`/admin/categories?saved=${encodeURIComponent(category.slug)}`);
  } catch (error) {
    if (error instanceof Error && error.message === "NEXT_REDIRECT") throw error;
    const digest = (error as { digest?: string } | null)?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw error;
    return { ok: false, error: errorMessage(error, "Could not save the category.") };
  }
}

export async function deleteCategoryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await requireAdmin())) return { ok: false, error: "Admin access required." };
  const id = formString(formData, "id");
  if (!id) return { ok: false, error: "Category not found." };
  try {
    await deleteCategory(id);
    revalidatePath("/", "layout");
    revalidatePath("/admin/categories");
    redirect("/admin/categories?deleted=1");
  } catch (error) {
    if (error instanceof Error && error.message === "NEXT_REDIRECT") throw error;
    const digest = (error as { digest?: string } | null)?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw error;
    return { ok: false, error: errorMessage(error, "Could not delete the category.") };
  }
}

export async function runSyncAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await requireAdmin())) return { ok: false, error: "Admin access required." };
  void formData;
  try {
    const result = await syncDealers({ triggeredBy: "admin" });
    revalidatePath("/admin/sync");
    revalidatePath("/admin/dealers");
    revalidatePath("/admin");
    revalidatePath("/dealers");
    revalidatePath("/");
    return {
      ok: result.status === "SUCCESS",
      message: result.message,
      error: result.status === "SUCCESS" ? undefined : result.message,
      stamp: Date.now(),
    };
  } catch (error) {
    return { ok: false, error: errorMessage(error, "Dealer sync failed unexpectedly.") };
  }
}
