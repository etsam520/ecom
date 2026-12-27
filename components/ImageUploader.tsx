"use client";

import { useEffect, useState, type DragEvent as ReactDragEvent, type ReactNode } from "react";
import { useFilePicker } from "@/components/admin/FilePickerProvider";
import { hasDraggedLibraryFile, notifyLibraryFilePicked, readDraggedLibraryFile } from "@/lib/file-drag";
import {
  IMAGE_ACCEPT_ATTRIBUTE,
  IMAGE_FORMAT_HINT,
  type UploadFolder,
} from "@/lib/upload-rules";

type ImageUploaderProps = {
  name: string;
  id?: string;
  defaultValue?: string;
  label?: ReactNode;
  hint?: string;
  placeholder?: string;
  folder?: UploadFolder;
  aspect?: "square" | "wide";
  onChange?: (url: string) => void;
};

type UploadResponse = {
  ok?: boolean;
  error?: string;
  file?: { url?: string };
};

function isPreviewableUrl(value: string) {
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith("/");
}

export default function ImageUploader({
  name,
  id,
  defaultValue = "",
  label,
  hint,
  placeholder = "Paste an image URL (https://… or /path)",
  folder = "uploads",
  aspect = "wide",
  onChange,
}: ImageUploaderProps) {
  const filePicker = useFilePicker();
  const acceptLocalFiles = !filePicker;
  const [url, setUrl] = useState(defaultValue);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewBroken, setPreviewBroken] = useState(false);
  const [dropActive, setDropActive] = useState(false);

  const inputId = id ?? `${name}-field`;
  const fileInputId = `${inputId}-file`;
  const previewBox = aspect === "square" ? "h-24 w-24" : "h-24 w-40";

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

  function updateUrl(next: string) {
    setUrl(next);
    setPreviewBroken(false);
    onChange?.(next);
  }

  async function handleFile(file: File) {
    setError(null);
    if (file.size === 0) {
      setError("The file is empty.");
      return;
    }
    if (file.type && !file.type.startsWith("image/")) {
      setError("Only image files can be used here. Choose a JPG, PNG, WebP, GIF or AVIF image.");
      return;
    }
    setPending(true);
    try {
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
        setError(payload?.error || "The image could not be uploaded. Please try again.");
        return;
      }
      updateUrl(uploadedUrl);
    } catch {
      setError("The image could not be uploaded. Check your connection and try again.");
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
      setError(null);
      updateUrl(dragged.url);
      notifyLibraryFilePicked();
      return;
    }
    const file = event.dataTransfer?.files?.[0] ?? null;
    if (file && acceptLocalFiles) void handleFile(file);
  }

  const showPreview = Boolean(url.trim()) && isPreviewableUrl(url) && !previewBroken;

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`transition-colors ${
        dropActive ? "rounded-xl bg-ember/5 outline-2 outline-offset-4 outline-dashed outline-ember" : ""
      }`}
    >
      {label ? (
        <label className="label" htmlFor={inputId}>
          {label}
        </label>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div
          className={`${previewBox} flex shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-paper transition-colors ${
            dropActive ? "border-ember" : "border-rule"
          }`}
        >
          {showPreview ? (
            <img
              src={url.trim()}
              alt=""
              className="h-full w-full object-cover"
              onError={() => setPreviewBroken(true)}
            />
          ) : (
            <span className="px-2 text-center text-[11px] leading-tight text-ink-soft">
              {url.trim() && !previewBroken ? "Selected file" : "No image"}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <input
            id={inputId}
            name={name}
            type="text"
            inputMode="url"
            maxLength={2048}
            value={url}
            onChange={(event) => updateUrl(event.target.value)}
            placeholder={placeholder}
            autoComplete="off"
            spellCheck={false}
            className="input"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {filePicker ? (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                aria-haspopup="dialog"
                onClick={() =>
                  filePicker.openPicker({
                    imagesOnly: true,
                    uploadFolder: folder,
                    onPick: (file) => {
                      setError(null);
                      updateUrl(file.url);
                    },
                  })
                }
              >
                Choose from library
              </button>
            ) : (
              <>
                <label
                  htmlFor={fileInputId}
                  className={`btn btn-outline btn-sm cursor-pointer ${pending ? "pointer-events-none opacity-60" : ""}`}
                  aria-disabled={pending}
                >
                  {pending ? "Uploading…" : url.trim() ? "Replace image" : "Upload image"}
                </label>
                <input
                  id={fileInputId}
                  type="file"
                  accept={IMAGE_ACCEPT_ATTRIBUTE}
                  className="sr-only"
                  disabled={pending}
                  onChange={(event) => {
                    const input = event.currentTarget;
                    const file = input.files?.[0];
                    input.value = "";
                    if (file) void handleFile(file);
                  }}
                />
              </>
            )}
            {url.trim() && !pending ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => updateUrl("")}>
                Remove
              </button>
            ) : null}
            <span className="sr-only" role="status">
              {pending ? "Uploading image…" : ""}
            </span>
          </div>
          {dropActive ? (
            <p className="mt-2 text-[11px] font-semibold text-ember">Drop the image here to use it.</p>
          ) : error ? (
            <p className="mt-2 text-xs text-red-700" role="alert">
              {error}
            </p>
          ) : (
            <p className="mt-2 text-[11px] text-ink-soft">{hint ?? `${IMAGE_FORMAT_HINT} · up to 5 MB`}</p>
          )}
        </div>
      </div>
    </div>
  );
}
