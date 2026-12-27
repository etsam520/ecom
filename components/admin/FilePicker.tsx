"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent as ReactDragEvent } from "react";
import { copyTextToClipboard } from "@/lib/clipboard";
import { hasDraggedLibraryFile, startLibraryFileDrag } from "@/lib/file-drag";
import { formatBytes, formatDate } from "@/lib/format";
import type { StoredFile } from "@/lib/storage";
import {
  IMAGE_ACCEPT_ATTRIBUTE,
  UPLOAD_ACCEPT_ATTRIBUTE,
  type UploadFolder,
} from "@/lib/upload-rules";

type UploadResponse = {
  ok?: boolean;
  error?: string;
  file?: { url?: string };
};

type UploadItem = {
  id: string;
  name: string;
  status: "uploading" | "done" | "error";
  error?: string;
};

function canAcceptLocalDrop(dataTransfer: DataTransfer | null): boolean {
  if (!dataTransfer) return false;
  if (hasDraggedLibraryFile(dataTransfer)) return false;
  return Array.from(dataTransfer.types).includes("Files");
}

export type FilePickerProps = {
  open: boolean;
  onClose: () => void;
  onPick?: (file: StoredFile) => void;
  imagesOnly?: boolean;
  title?: string;
  uploadFolder?: UploadFolder;
};

export default function FilePicker({
  open,
  onClose,
  onPick,
  imagesOnly = false,
  title,
  uploadFolder = "uploads",
}: FilePickerProps) {
  const selecting = Boolean(onPick);
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [draggingCard, setDraggingCard] = useState(false);
  const [uploadOver, setUploadOver] = useState(false);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const uploadId = useRef(0);

  const uploading = uploads.some((item) => item.status === "uploading");

  const loadFiles = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch("/api/files", { cache: "no-store" });
      let payload: { ok?: boolean; error?: string; files?: StoredFile[] } | null = null;
      try {
        payload = (await response.json()) as { ok?: boolean; error?: string; files?: StoredFile[] };
      } catch {
        payload = null;
      }
      if (!response.ok || !payload?.ok || !Array.isArray(payload.files)) {
        throw new Error(payload?.error || "The file library could not be loaded. Please try again.");
      }
      setFiles(payload.files);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "The file library could not be loaded. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setQuery("");
    setCopiedKey(null);
    setCopyError(null);
    setDraggingCard(false);
    setUploadOver(false);
    setUploads([]);
    setUploadError(null);
    void loadFiles();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => searchRef.current?.focus(), 30);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      const target = previousFocus.current;
      if (target && document.contains(target)) target.focus({ preventScroll: true });
    };
  }, [open, loadFiles]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [open, onClose]);

  useEffect(() => {
    if (!draggingCard) return;
    const preventDrop = (event: DragEvent) => {
      const dataTransfer = event.dataTransfer;
      if (!dataTransfer) return;
      const isLibraryDrag =
        Array.from(dataTransfer.types).includes("application/x-firmexpo-file") || hasDraggedLibraryFile(dataTransfer);
      if (!isLibraryDrag) return;
      event.preventDefault();
      if (event.type === "dragover") dataTransfer.dropEffect = "copy";
    };
    window.addEventListener("dragover", preventDrop);
    window.addEventListener("drop", preventDrop);
    return () => {
      window.removeEventListener("dragover", preventDrop);
      window.removeEventListener("drop", preventDrop);
    };
  }, [draggingCard]);

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  async function handleUpload(selected: File[]) {
    if (selected.length === 0 || uploading) return;
    setUploadError(null);
    if (imagesOnly) {
      const nonImage = selected.find((file) => file.type && !file.type.startsWith("image/"));
      if (nonImage) {
        setUploadError("Only image files can be uploaded here. Choose a JPG, PNG, WebP, GIF or AVIF image.");
        return;
      }
    }
    const items = selected.map((file) => {
      uploadId.current += 1;
      return { id: `picker-upload-${uploadId.current}`, file, name: file.name || "file" };
    });
    setUploads(items.map((item) => ({ id: item.id, name: item.name, status: "uploading" as const })));
    let succeeded = 0;
    let lastError = "";
    for (const item of items) {
      try {
        const body = new FormData();
        body.append("file", item.file);
        body.append("folder", uploadFolder);
        const response = await fetch("/api/uploads", { method: "POST", body });
        let payload: UploadResponse | null = null;
        try {
          payload = (await response.json()) as UploadResponse;
        } catch {
          payload = null;
        }
        const uploadedUrl = payload?.file?.url;
        if (!response.ok || !payload?.ok || typeof uploadedUrl !== "string" || !uploadedUrl) {
          throw new Error(payload?.error || "Upload failed. Please try again.");
        }
        succeeded += 1;
        setUploads((current) =>
          current.map((entry) => (entry.id === item.id ? { ...entry, status: "done" as const } : entry)),
        );
      } catch (error) {
        lastError = error instanceof Error ? error.message : "Upload failed. Please try again.";
        setUploads((current) =>
          current.map((entry) =>
            entry.id === item.id ? { ...entry, status: "error" as const, error: lastError } : entry,
          ),
        );
      }
    }
    if (succeeded > 0) await loadFiles();
    if (lastError) {
      setUploadError(
        succeeded > 0
          ? `${succeeded} of ${items.length} files uploaded — ${lastError}`
          : lastError,
      );
    }
  }

  function handleCardDragStart(event: ReactDragEvent<HTMLDivElement>, file: StoredFile) {
    startLibraryFileDrag(event, {
      key: file.key,
      url: file.url,
      name: file.name,
      kind: file.kind,
      format: file.format,
    });
    setDraggingCard(true);
  }

  async function handleCopy(file: StoredFile) {
    setCopyError(null);
    const copied = await copyTextToClipboard(file.url);
    if (!copied) {
      setCopyError(`Could not copy automatically — copy this URL manually: ${file.url}`);
      return;
    }
    setCopiedKey(file.key);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => {
      setCopiedKey((current) => (current === file.key ? null : current));
    }, 1800);
  }

  function handleSelect(file: StoredFile) {
    if (!onPick) return;
    if (imagesOnly && file.kind !== "image") return;
    onPick(file);
  }

  if (!open) return null;

  const needle = query.trim().toLowerCase();
  const available = imagesOnly ? files.filter((file) => file.kind === "image") : files;
  const filtered = needle
    ? available.filter((file) => file.name.toLowerCase().includes(needle) || file.key.toLowerCase().includes(needle))
    : available;
  const dialogTitle = title ?? (selecting ? "Choose an image" : "File library");

  return (
    <>
      <div
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && !draggingCard) onClose();
        }}
        className={`fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 transition-colors duration-150 sm:p-8 ${
          draggingCard ? "pointer-events-none bg-transparent" : "bg-ink/55 backdrop-blur-[2px]"
        }`}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={dialogTitle}
          className={`my-auto flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-rule bg-white shadow-[0_30px_80px_-30px_rgba(23,34,46,0.55)] transition-opacity duration-150 ${
            draggingCard ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <div className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-ink">{dialogTitle}</h2>
              <p className="mt-0.5 text-xs text-ink-soft">
                {selecting
                  ? `Click ${imagesOnly ? "an image" : "a file"} to use it in this field, or upload a new one on the right.`
                  : "Drag a file onto an image field to use it, or click a file to copy its URL."}
              </p>
            </div>
            <button type="button" onClick={onClose} className="btn btn-ghost btn-sm shrink-0" aria-label={`Close ${dialogTitle.toLowerCase()}`}>
              Close <span className="text-ink-soft">(Esc)</span>
            </button>
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[minmax(0,1fr)_260px]">
            <div className="flex min-h-0 flex-col gap-3 p-4 sm:p-5">
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search files…"
                aria-label="Search files"
                className="input w-full"
              />
              {copyError ? (
                <p className="break-words text-xs text-red-700" role="alert">
                  {copyError}
                </p>
              ) : null}
              <div className="min-h-[260px] flex-1 overflow-y-auto pr-1">
                {loading ? (
                  <p className="py-12 text-center text-sm text-ink-soft">Loading files…</p>
                ) : loadError ? (
                  <div className="py-12 text-center">
                    <p className="text-sm text-red-700" role="alert">
                      {loadError}
                    </p>
                    <button type="button" onClick={() => void loadFiles()} className="btn btn-outline btn-sm mt-3">
                      Try again
                    </button>
                  </div>
                ) : filtered.length === 0 ? (
                  <p className="py-12 text-center text-sm text-ink-soft">
                    {available.length === 0 && !needle
                      ? imagesOnly
                        ? "No images yet — upload one in the upload box on the right."
                        : "No files yet — drag files into the upload box on the right to add them."
                      : needle
                        ? `No files match “${query.trim()}”.`
                        : "No files yet — drag files into the upload box on the right to add them."}
                  </p>
                ) : (
                  <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                    {filtered.map((file) => {
                      const copied = copiedKey === file.key;
                      return (
                        <li key={file.key}>
                          <div
                            draggable
                            role="button"
                            tabIndex={0}
                            onDragStart={(event) => handleCardDragStart(event, file)}
                            onDragEnd={() => setDraggingCard(false)}
                            onClick={() => (selecting ? handleSelect(file) : void handleCopy(file))}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                if (selecting) handleSelect(file);
                                else void handleCopy(file);
                              }
                            }}
                            title={
                              selecting
                                ? `${file.name} · ${formatBytes(file.size)} · ${formatDate(file.uploadedAt)} — click to use ${imagesOnly ? "this image" : "this file"}`
                                : `${file.name} · ${formatBytes(file.size)} · ${formatDate(file.uploadedAt)} — drag onto a field, or click to copy URL`
                            }
                            className="group relative cursor-grab select-none overflow-hidden rounded-xl border border-rule bg-paper text-left outline-none transition-shadow hover:border-ink/30 hover:shadow-[0_10px_24px_-18px_rgba(23,34,46,0.5)] focus-visible:ring-2 focus-visible:ring-ember active:cursor-grabbing"
                          >
                            <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden border-b border-rule bg-mist">
                              {file.kind === "image" ? (
                                <img
                                  src={file.url}
                                  alt=""
                                  loading="lazy"
                                  draggable={false}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <span className="font-laila text-lg font-bold tracking-wide text-ink">
                                  {file.format || "FILE"}
                                </span>
                              )}
                              {selecting ? (
                                <span className="absolute inset-x-0 bottom-0 bg-ink/80 py-1 text-center text-[10px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                                  Use {imagesOnly ? "this image" : "this file"}
                                </span>
                              ) : copied ? (
                                <span className="absolute inset-0 flex items-center justify-center bg-ink/80 text-xs font-semibold text-white">
                                  Copied!
                                </span>
                              ) : null}
                            </div>
                            <div className="px-2 py-1.5">
                              <p className="truncate text-xs font-semibold text-ink">{file.name}</p>
                              <p className="mt-0.5 truncate text-[10px] text-ink-soft">
                                {formatBytes(file.size)} · {formatDate(file.uploadedAt)}
                              </p>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-rule p-4 sm:p-5 md:border-l md:border-t-0">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-soft">Upload</p>
              <label
                htmlFor="picker-upload-input"
                onDragOver={(event) => {
                  if (!canAcceptLocalDrop(event.dataTransfer)) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "copy";
                  setUploadOver(true);
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setUploadOver(false);
                }}
                onDrop={(event) => {
                  if (!canAcceptLocalDrop(event.dataTransfer)) return;
                  event.preventDefault();
                  event.stopPropagation();
                  setUploadOver(false);
                  const dropped = event.dataTransfer?.files ? Array.from(event.dataTransfer.files) : [];
                  if (dropped.length > 0) void handleUpload(dropped);
                }}
                className={`flex min-h-[220px] flex-1 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
                  uploadOver ? "border-ember bg-ember/10" : "border-rule-strong bg-mist/60 hover:border-ink/30 hover:bg-mist"
                } ${uploading ? "pointer-events-none opacity-70" : ""}`}
              >
                <span className="font-laila text-lg font-bold text-ink">Drag &amp; upload</span>
                <span className="text-xs leading-relaxed text-ink-soft">
                  {uploading ? "Uploading…" : "Drop files here or click to browse"}
                </span>
                <span className="mt-1 text-[11px] leading-relaxed text-ink-soft">
                  {imagesOnly ? (
                    <>
                      Images: JPG, PNG, WebP, GIF, AVIF
                      <br />
                    </>
                  ) : (
                    <>
                      Images: JPG, PNG, WebP, GIF, AVIF
                      <br />
                      Docs: PDF, ZIP, DOCX, XLSX, PPTX, CSV, TXT
                      <br />
                    </>
                  )}
                  Up to 5 MB each
                </span>
              </label>
              <input
                id="picker-upload-input"
                type="file"
                multiple
                accept={imagesOnly ? IMAGE_ACCEPT_ATTRIBUTE : UPLOAD_ACCEPT_ATTRIBUTE}
                className="sr-only"
                disabled={uploading}
                onChange={(event) => {
                  const input = event.currentTarget;
                  const selected = input.files ? Array.from(input.files) : [];
                  input.value = "";
                  if (selected.length > 0) void handleUpload(selected);
                }}
              />
              {uploads.length > 0 ? (
                <ul className="max-h-24 overflow-y-auto text-[11px] leading-relaxed">
                  {uploads.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-2">
                      <span className="min-w-0 truncate text-ink">{item.name}</span>
                      <span
                        className={`shrink-0 ${
                          item.status === "error"
                            ? "text-red-700"
                            : item.status === "done"
                              ? "font-semibold text-green-700"
                              : "text-ink-soft"
                        }`}
                      >
                        {item.status === "uploading"
                          ? "Uploading…"
                          : item.status === "done"
                            ? "Uploaded"
                            : item.error || "Failed"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {uploadError ? (
                <p className="break-words text-[11px] text-red-700" role="alert">
                  {uploadError}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule bg-paper px-5 py-2.5 text-[11px] text-ink-soft">
            <span>
              {selecting
                ? `Click ${imagesOnly ? "an image" : "a file"} to use it · Drag onto a field to use it`
                : "Click a file to copy its URL · Drag a file onto an image field to use it"}
            </span>
            <span>
              {available.length} {imagesOnly ? "image" : "file"}
              {available.length === 1 ? "" : "s"} · Ctrl+O opens · Esc closes
            </span>
          </div>
        </div>
      </div>
      {draggingCard ? (
        <div className="pointer-events-none fixed left-1/2 top-4 z-[60] -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white shadow-lg">
          Drop the file on a field to use it · release elsewhere to cancel
        </div>
      ) : null}
    </>
  );
}
