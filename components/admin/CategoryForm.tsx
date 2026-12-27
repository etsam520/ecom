"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveCategoryAction } from "@/app/actions/admin";
import ImageUploader from "@/components/ImageUploader";
import SubmitButton from "@/components/SubmitButton";
import { IDLE_ACTION_STATE } from "@/lib/action-state";
import { ART_KEYS, ART_LABELS, type ArtKey } from "@/lib/catalog";

export type CategoryFormInitial = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  tagsText: string;
  thumbnailUrl: string;
  iconUrl: string;
  art: ArtKey;
  sortOrder: number;
  isActive: boolean;
};

export default function CategoryForm({ initial }: { initial?: CategoryFormInitial | null }) {
  const [state, formAction] = useActionState(saveCategoryAction, IDLE_ACTION_STATE);
  const isEdit = Boolean(initial);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      {state.error && (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      )}

      <section className="card card-pad">
        <h2 className="text-lg font-semibold text-ink">Category basics</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="category-name">
              Name *
            </label>
            <input
              id="category-name"
              name="name"
              required
              maxLength={120}
              defaultValue={initial?.name ?? ""}
              placeholder="e.g. Hydraulic pumps"
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="category-slug">
              URL slug{" "}
              <span className="font-normal normal-case tracking-normal">(optional)</span>
            </label>
            <input
              id="category-slug"
              name="slug"
              maxLength={120}
              defaultValue={initial?.slug ?? ""}
              placeholder="auto-generated from the name"
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              className="input font-mono text-[13px]"
            />
            <p className="mt-1 text-[11px] text-ink-soft">
              Lowercase letters, numbers and hyphens. Leave blank to keep the current slug.
            </p>
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="category-tagline">
              Tagline
            </label>
            <input
              id="category-tagline"
              name="tagline"
              maxLength={200}
              defaultValue={initial?.tagline ?? ""}
              placeholder="Short line shown on cards and below the category title"
              className="input"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="category-description">
              Description
            </label>
            <textarea
              id="category-description"
              name="description"
              rows={5}
              maxLength={20000}
              defaultValue={initial?.description ?? ""}
              placeholder="What buyers will find in this category, typical applications and product lines…"
              className="textarea"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="category-tags">
              Keywords / search tags
            </label>
            <textarea
              id="category-tags"
              name="tags"
              rows={3}
              defaultValue={initial?.tagsText ?? ""}
              placeholder="hydraulic pump, gear pump, piston pump"
              className="textarea"
            />
            <p className="mt-1 text-[11px] text-ink-soft">
              Comma or newline separated. Used in dealer matching, product search and page metadata.
            </p>
          </div>
          {isEdit && (
            <p className="text-[11px] leading-relaxed text-ink-soft sm:col-span-2">
              Changing the name or slug also updates every product in this category and the category
              tags on dealer profiles. Existing inquiry snapshots keep their original wording.
            </p>
          )}
        </div>
      </section>

      <section className="card card-pad">
        <h2 className="text-lg font-semibold text-ink">Thumbnail &amp; icon</h2>
        <p className="mt-1 text-xs leading-relaxed text-ink-soft">
          Choose an image from the file library or paste any hosted link. Thumbnails replace the
          illustration on category cards; the icon is shown beside the category name.
        </p>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <div>
            <ImageUploader
              id="category-thumbnail"
              name="thumbnailUrl"
              label="Thumbnail image link"
              defaultValue={initial?.thumbnailUrl ?? ""}
              folder="categories"
              aspect="wide"
              placeholder="Choose from the library or paste a link (https://… or /path)"
              hint="Wide image (about 16:10 works best). JPG, PNG, WebP, GIF or AVIF · up to 5 MB · Ctrl+O opens the library"
            />
            <p className="mt-2 text-[11px] text-ink-soft">
              Shown on the homepage, category index and category header. Leave empty to use the
              illustration below.
            </p>
          </div>
          <div>
            <ImageUploader
              id="category-icon"
              name="iconUrl"
              label="Icon link"
              defaultValue={initial?.iconUrl ?? ""}
              folder="categories"
              aspect="square"
              placeholder="Choose from the library or paste a link (https://… or /path)"
              hint="Square image or SVG link. Shown beside the category name · up to 5 MB"
            />
            <p className="mt-2 text-[11px] text-ink-soft">
              On white tile backgrounds, so a transparent PNG, WebP or SVG link works best.
            </p>
          </div>
          <div className="lg:col-span-2">
            <label className="label" htmlFor="category-art">
              Illustration style{" "}
              <span className="font-normal normal-case tracking-normal">(fallback when no thumbnail)</span>
            </label>
            <select
              id="category-art"
              name="art"
              defaultValue={initial?.art ?? "machinery"}
              className="select sm:max-w-sm"
            >
              {ART_KEYS.map((key) => (
                <option key={key} value={key}>
                  {ART_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="card card-pad">
        <h2 className="text-lg font-semibold text-ink">Display &amp; visibility</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="category-order">
              Display order
            </label>
            <input
              id="category-order"
              name="sortOrder"
              type="number"
              inputMode="numeric"
              min={0}
              max={9999}
              step={1}
              defaultValue={initial?.sortOrder ?? ""}
              placeholder="Auto (next position)"
              className="input"
            />
            <p className="mt-1 text-[11px] text-ink-soft">
              Lower numbers appear first. Leave blank on a new category to append it at the end.
            </p>
          </div>
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-rule bg-paper px-3.5 py-2.5 text-sm text-ink">
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={initial?.isActive ?? true}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#ec740a]"
            />
            <span>
              <span className="font-medium">Listed publicly</span>
              <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">
                Hidden categories keep their page for existing links, but are left out of the
                homepage, category index, filters, sitemap and llms.txt.
              </span>
            </span>
          </label>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/categories" className="btn btn-outline btn-sm">
          ← Back to categories
        </Link>
        <SubmitButton className="btn btn-primary btn-lg" pendingText="Saving category…">
          {isEdit ? "Save changes" : "Create category"}
        </SubmitButton>
      </div>
    </form>
  );
}
