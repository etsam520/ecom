"use client";

import { useEffect, useRef, useState, type DragEvent as ReactDragEvent } from "react";
import { useFilePicker } from "@/components/admin/FilePickerProvider";
import {
  hasDraggedLibraryFile,
  notifyLibraryFilePicked,
  readDraggedLibraryFile,
} from "@/lib/file-drag";
import {
  PRODUCT_IMAGE_LIMIT,
  isAllowedMediaUrl,
} from "@/lib/product-media";
import {
  IMAGE_ACCEPT_ATTRIBUTE,
  IMAGE_FORMAT_HINT,
  type UploadFolder,
} from "@/lib/upload-rules";

type GalleryEntry = {
  key: number;
  url: string;
};

type UploadResponse = {
  ok?: boolean;
  error?: string;
  file?: { url?: string };
};

function GalleryPreview({ url }: { url: string }) {
  const trimmed = url.trim();
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setBroken(false);
  }, [trimmed]);

  const showPreview = Boolean(trimmed) && isAllowedMediaUrl(trimmed) && !broken;

  return (
    <div className="flex h-24 w-full shrink-0 items-center justify-center overflow-hidden border border-rule bg-paper sm:w-36">
      {showPreview ? (
        <img
          src={trimmed}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setBroken(true)}
        />
      ) : (
        <span className="px-2 text-center text-[11px] leading-tight text-ink-soft">
          {trimmed ? (broken ? "Preview unavailable" : "No preview") : "No image"}
        </span>
      )}
    </div>
  );
}

export default function ProductMediaFields({
  initialImages = [],
  folder = "products",
}: {
  initialImages?: string[];
  folder?: UploadFolder;
}) {
  const filePicker = useFilePicker();
  const acceptLocalFiles = !filePicker;
  const nextKey = useRef(initialImages.length + 1);
  const [entries, setEntries] = useState<GalleryEntry[]>(() =>
    initialImages.map((url, index) => ({ key: index, url })),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dropActive, setDropActive] = useState(false);

  useEffect(() => {
    if (!dropActive) return;
    const clear = () => setDropActive(false);
    window.addEventListener("dragend", clear);
    window.addEventListener("drop", clear);
    return () => {
      window.removeEventListener("dragend", clear);
      window.removeEventListener("drop", clear);
    };
  }, [dropActive]);

  function canAddMore(current: GalleryEntry[]) {
    return current.length < PRODUCT_IMAGE_LIMIT || current.some((entry) => !entry.url.trim());
  }

  function addUrl(url: string) {
    setError(null);
    const nextKeyValue = nextKey.current++;
    setEntries((current) => {
      const emptyIndex = current.findIndex((entry) => !entry.url.trim());
      if (emptyIndex >= 0) {
        return current.map((entry, index) =>
          index === emptyIndex ? { ...entry, url } : entry,
        );
      }
      if (current.length >= PRODUCT_IMAGE_LIMIT) return current;
      return [...current, { key: nextKeyValue, url }];
    });
  }

  function openAddPicker() {
    if (!filePicker) return;
    if (!canAddMore(entries)) {
      setError(`You can add up to ${PRODUCT_IMAGE_LIMIT} images.`);
      return;
    }
    setError(null);
    filePicker.openPicker({
      imagesOnly: true,
      uploadFolder: folder,
      title: "Choose a product image",
      onPick: (file) => addUrl(file.url),
    });
  }

  function openReplacePicker(key: number) {
    if (!filePicker) return;
    setError(null);
    filePicker.openPicker({
      imagesOnly: true,
      uploadFolder: folder,
      title: "Replace product image",
      onPick: (file) => {
        setError(null);
        setEntries((current) =>
          current.map((entry) => (entry.key === key ? { ...entry, url: file.url } : entry)),
        );
      },
    });
  }

  function addBlankEntry() {
    if (!canAddMore(entries)) {
      setError(`You can add up to ${PRODUCT_IMAGE_LIMIT} images.`);
      return;
    }
    setError(null);
    const key = nextKey.current++;
    setEntries((current) => [...current, { key, url: "" }]);
  }

  function updateEntry(key: number, url: string) {
    setEntries((current) =>
      current.map((entry) => (entry.key === key ? { ...entry, url } : entry)),
    );
  }

  function removeEntry(key: number) {
    setError(null);
    setEntries((current) => current.filter((entry) => entry.key !== key));
  }

  function moveEntry(key: number, delta: number) {
    setEntries((current) => {
      const index = current.findIndex((entry) => entry.key === key);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  }

  function makeCover(key: number) {
    setEntries((current) => {
      const index = current.findIndex((entry) => entry.key === key);
      if (index <= 0) return current;
      const next = [...current];
      const [item] = next.splice(index, 1);
      return [item, ...next];
    });
  }

  async function uploadImageFile(file: File): Promise<string> {
    if (file.size === 0) throw new Error("The file is empty.");
    if (file.type && !file.type.startsWith("image/")) {
      throw new Error("Only image files can be used here. Choose a JPG, PNG, WebP, GIF or AVIF image.");
    }
    const body = new FormData();
    body.append("file", file);
    body.append("folder", folder);
    const response = await fetch("/api/uploads", { method: "POST", body });
    let payload: UploadResponse | null = null;
    try {
      payload = (await response.json()) as UploadResponse;
    } catch {
      payload = null;
    }
    const uploadedUrl = payload?.file?.url;
    if (!response.ok || !payload?.ok || typeof uploadedUrl !== "string" || !uploadedUrl) {
      throw new Error(payload?.error || "The image could not be uploaded. Please try again.");
    }
    return uploadedUrl;
  }

  async function handleLocalFiles(files: File[]) {
    if (files.length === 0) return;
    const available = Math.max(0, PRODUCT_IMAGE_LIMIT - entries.length);
    if (available === 0) {
      setError(`You can add up to ${PRODUCT_IMAGE_LIMIT} images.`);
      return;
    }
    setError(null);
    setPending(true);
    try {
      for (const file of files.slice(0, available)) {
        const uploadedUrl = await uploadImageFile(file);
        addUrl(uploadedUrl);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "The image could not be uploaded. Check your connection and try again.",
      );
    } finally {
      setPending(false);
    }
  }

  function canAcceptDrop(dataTransfer: DataTransfer | null): boolean {
    if (!dataTransfer) return false;
    if (hasDraggedLibraryFile(dataTransfer)) return true;
    return acceptLocalFiles && Array.from(dataTransfer.types).includes("Files");
  }

  function handleDragOver(event: ReactDragEvent<HTMLDivElement>) {
    if (!canAcceptDrop(event.dataTransfer)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setDropActive(true);
  }

  function handleDragLeave(event: ReactDragEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropActive(false);
  }

  function handleDrop(event: ReactDragEvent<HTMLDivElement>) {
    if (!canAcceptDrop(event.dataTransfer)) return;
    event.preventDefault();
    setDropActive(false);
    const dragged = readDraggedLibraryFile(event.dataTransfer);
    if (dragged) {
      if (dragged.kind !== "image") {
        setError("Only image files can be used here. Choose an image from the library.");
        return;
      }
      if (!canAddMore(entries)) {
        setError(`You can add up to ${PRODUCT_IMAGE_LIMIT} images.`);
        return;
      }
      addUrl(dragged.url);
      notifyLibraryFilePicked();
      return;
    }
    const files = event.dataTransfer?.files ? Array.from(event.dataTransfer.files) : [];
    if (files.length > 0 && acceptLocalFiles) void handleLocalFiles(files);
  }

  const atLimit = !canAddMore(entries);
  const fileInputId = "product-images-file";

  return (
    <div
      role="group"
      aria-labelledby="product-images-label"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`transition-colors ${
        dropActive ? "bg-ember/5 outline-2 outline-offset-4 outline-dashed outline-ember" : ""
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p id="product-images-label" className="label !mb-0">
            Product images{" "}
            <span className="font-normal normal-case tracking-normal">(optional)</span>
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
            First image is the cover shown on product cards. Add several images to show a gallery
            with thumbnails on the product page — up to {PRODUCT_IMAGE_LIMIT} images.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {filePicker ? (
            <button
              type="button"
              className={`btn btn-outline btn-sm ${atLimit || pending ? "pointer-events-none opacity-60" : ""}`}
              aria-haspopup="dialog"
              aria-disabled={atLimit || pending}
              onClick={openAddPicker}
            >
              Choose from library
            </button>
          ) : (
            <>
              <label
                htmlFor={fileInputId}
                className={`btn btn-outline btn-sm cursor-pointer ${atLimit || pending ? "pointer-events-none opacity-60" : ""}`}
                aria-disabled={atLimit || pending}
              >
                {pending ? "Uploading…" : "Upload images"}
              </label>
              <input
                id={fileInputId}
                type="file"
                multiple
                accept={IMAGE_ACCEPT_ATTRIBUTE}
                className="sr-only"
                disabled={pending || atLimit}
                onChange={(event) => {
                  const input = event.currentTarget;
                  const files = input.files ? Array.from(input.files) : [];
                  input.value = "";
                  if (files.length > 0) void handleLocalFiles(files);
                }}
              />
            </>
          )}
          <button
            type="button"
            className={`btn btn-ghost btn-sm ${atLimit ? "pointer-events-none opacity-60" : ""}`}
            aria-disabled={atLimit}
            onClick={addBlankEntry}
          >
            + Add image link
          </button>
        </div>
      </div>

      {entries.length === 0 ? (
        <div
          className={`mt-4 flex flex-col items-center justify-center border border-dashed px-4 py-8 text-center transition-colors ${
            dropActive ? "border-ember bg-ember/5" : "border-rule bg-paper"
          }`}
        >
          <p className="text-sm font-semibold text-ink">No product images yet</p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-soft">
            Paste an image URL, choose one from the file library, or add a single image for the
            standard product view. Add more than one to enable thumbnails on the product page.
          </p>
          <div className="mt-3">
            <button type="button" className="btn btn-outline btn-sm" onClick={addBlankEntry}>
              + Add image link
            </button>
          </div>
        </div>
      ) : (
        <ol className="mt-4 flex flex-col gap-3">
          {entries.map((entry, index) => (
            <li
              key={entry.key}
              className="flex flex-col gap-3 border border-rule bg-white p-3 sm:flex-row sm:items-start"
            >
              <GalleryPreview url={entry.url} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                  <span className="text-xs font-semibold text-ink">Image {index + 1}</span>
                  {index === 0 ? <span className="badge badge-dark">Cover</span> : null}
                  <div className="ml-auto flex flex-wrap items-center gap-1">
                    {index > 0 ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => makeCover(entry.key)}
                      >
                        Make cover
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Move image ${index + 1} up`}
                      disabled={index === 0}
                      onClick={() => moveEntry(entry.key, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Move image ${index + 1} down`}
                      disabled={index === entries.length - 1}
                      onClick={() => moveEntry(entry.key, 1)}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => removeEntry(entry.key)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <input
                  name="images"
                  type="text"
                  inputMode="url"
                  maxLength={2048}
                  value={entry.url}
                  onChange={(event) => updateEntry(entry.key, event.target.value)}
                  aria-label={`Image ${index + 1} URL`}
                  placeholder="Paste an image URL (https://… or /path)"
                  autoComplete="off"
                  spellCheck={false}
                  className="input mt-2"
                />
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {filePicker ? (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      aria-haspopup="dialog"
                      onClick={() => openReplacePicker(entry.key)}
                    >
                      Choose from library
                    </button>
                  ) : null}
                  <span className="text-[11px] text-ink-soft">
                    {index === 0 ? "Used as the product cover." : "Shown in the gallery and thumbnails."}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      {dropActive ? (
        <p className="mt-2 text-[11px] font-semibold text-ember">Drop the image here to add it.</p>
      ) : error ? (
        <p className="mt-2 text-xs text-red-700" role="alert">
          {error}
        </p>
      ) : (
        <p className="mt-2 text-[11px] text-ink-soft">
          {entries.length} of {PRODUCT_IMAGE_LIMIT} images · {IMAGE_FORMAT_HINT} · up to 5 MB each.
          Drag images from the file library here to add them.
        </p>
      )}
      <span className="sr-only" role="status">
        {pending ? "Uploading images…" : ""}
      </span>
    </div>
  );
}
