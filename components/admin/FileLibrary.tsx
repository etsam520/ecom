"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { copyTextToClipboard } from "@/lib/clipboard";
import { formatBytes, formatDate } from "@/lib/format";
import type { StoredFile } from "@/lib/storage";
import { UPLOAD_ACCEPT_ATTRIBUTE } from "@/lib/upload-rules";

type QueueStatus = "uploading" | "done" | "error";

type QueuedUpload = {
  id: string;
  name: string;
  size: number;
  status: QueueStatus;
  error?: string;
};

type Banner = { kind: "success" | "error"; text: string } | null;
type TypeFilter = "all" | "image" | "document";

type UploadResponse = {
  ok?: boolean;
  error?: string;
  file?: { url?: string };
};

export default function FileLibrary({
  initialFiles,
  initialError = null,
}: {
  initialFiles: StoredFile[];
  initialError?: string | null;
}) {
  const router = useRouter();
  const [files, setFiles] = useState<StoredFile[]>(initialFiles);
  const [query, setQuery] = useState("");
  const [folder, setFolder] = useState("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState<QueuedUpload[]>([]);
  const [banner, setBanner] = useState<Banner>(initialError ? { kind: "error", text: initialError } : null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const queueId = useRef(0);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setFiles(initialFiles);
  }, [initialFiles]);

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  const uploading = queue.some((item) => item.status === "uploading");
  const folders = useMemo(
    () => Array.from(new Set(files.map((file) => file.folder))).sort((left, right) => left.localeCompare(right)),
    [files],
  );
  const totalBytes = useMemo(() => files.reduce((sum, file) => sum + file.size, 0), [files]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return files.filter((file) => {
      if (folder !== "all" && file.folder !== folder) return false;
      if (typeFilter !== "all" && file.kind !== typeFilter) return false;
      if (!needle) return true;
      return file.name.toLowerCase().includes(needle) || file.key.toLowerCase().includes(needle);
    });
  }, [files, folder, query, typeFilter]);
  const filtersActive = query.trim().length > 0 || folder !== "all" || typeFilter !== "all";

  async function handleFiles(selected: File[]) {
    if (selected.length === 0 || uploading) return;
    setBanner(null);
    const items = selected.map((file) => {
      queueId.current += 1;
      return { id: `upload-${queueId.current}`, file, name: file.name || "file", size: file.size };
    });
    setQueue((current) => [
      ...items.map((item) => ({ id: item.id, name: item.name, size: item.size, status: "uploading" as const })),
      ...current,
    ]);

    let succeeded = 0;
    let failed = 0;
    for (const item of items) {
      try {
        const body = new FormData();
        body.append("file", item.file);
        body.append("folder", "uploads");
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
        setQueue((current) =>
          current.map((entry) => (entry.id === item.id ? { ...entry, status: "done" as const } : entry)),
        );
      } catch (error) {
        failed += 1;
        const message = error instanceof Error ? error.message : "Upload failed. Please try again.";
        setQueue((current) =>
          current.map((entry) =>
            entry.id === item.id ? { ...entry, status: "error" as const, error: message } : entry,
          ),
        );
      }
    }

    if (succeeded > 0) {
      setBanner(
        failed === 0
          ? {
              kind: "success",
              text: `Uploaded ${succeeded} file${succeeded === 1 ? "" : "s"}. Copy the URL from the card below.`,
            }
          : {
              kind: "error",
              text: `Uploaded ${succeeded} of ${items.length} files — ${failed} failed. See the upload list above for details.`,
            },
      );
      router.refresh();
    } else {
      setBanner({
        kind: "error",
        text:
          failed === 1
            ? "Upload failed — see the error in the upload list above."
            : `None of the ${failed} files could be uploaded — see the errors in the upload list above.`,
      });
    }
  }

  async function handleCopy(file: StoredFile) {
    const copied = await copyTextToClipboard(file.url);
    if (!copied) {
      setBanner({
        kind: "error",
        text: `Could not copy automatically. Select and copy this URL: ${file.url}`,
      });
      return;
    }
    setCopiedKey(file.key);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => {
      setCopiedKey((current) => (current === file.key ? null : current));
    }, 2000);
  }

  async function handleDelete(file: StoredFile) {
    const confirmed = window.confirm(
      `Delete “${file.name}” from storage?\n\nAny page still using this URL will show a broken image or file. This cannot be undone.`,
    );
    if (!confirmed) return;
    setDeletingKey(file.key);
    setBanner(null);
    try {
      const response = await fetch(`/api/files?key=${encodeURIComponent(file.key)}`, { method: "DELETE" });
      let payload: { ok?: boolean; error?: string } | null = null;
      try {
        payload = (await response.json()) as { ok?: boolean; error?: string };
      } catch {
        payload = null;
      }
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error || "The file could not be deleted. Please try again.");
      }
      setFiles((current) => current.filter((item) => item.key !== file.key));
      setBanner({ kind: "success", text: `Deleted ${file.name}.` });
      router.refresh();
    } catch (error) {
      setBanner({
        kind: "error",
        text: error instanceof Error ? error.message : "The file could not be deleted. Please try again.",
      });
    } finally {
      setDeletingKey(null);
    }
  }

  function clearFilters() {
    setQuery("");
    setFolder("all");
    setTypeFilter("all");
  }

  return (
    <div className="mt-6">
      {banner ? (
        <div
          className={`alert ${banner.kind === "success" ? "alert-success" : "alert-error"} mb-4 flex items-start justify-between gap-3`}
          role={banner.kind === "success" ? "status" : "alert"}
        >
          <span className="min-w-0 break-words">{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="shrink-0 text-xs font-semibold underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <section
        onDragOver={(event) => {
          event.preventDefault();
          if (!uploading) setDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const dropped = event.dataTransfer?.files ? Array.from(event.dataTransfer.files) : [];
          if (dropped.length > 0) void handleFiles(dropped);
        }}
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
          dragging ? "border-ember bg-ember/5" : "border-rule bg-paper"
        }`}
      >
        <input
          id="file-library-input"
          type="file"
          multiple
          accept={UPLOAD_ACCEPT_ATTRIBUTE}
          className="sr-only"
          disabled={uploading}
          onChange={(event) => {
            const input = event.currentTarget;
            const selected = input.files ? Array.from(input.files) : [];
            input.value = "";
            if (selected.length > 0) void handleFiles(selected);
          }}
        />
        <p className="text-sm font-semibold text-ink">
          {uploading ? "Uploading files…" : "Drag & drop files here"}
        </p>
        <div className="mt-3">
          <label
            htmlFor="file-library-input"
            className={`btn btn-primary btn-sm cursor-pointer ${uploading ? "pointer-events-none opacity-60" : ""}`}
            aria-disabled={uploading}
          >
            Choose files
          </label>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-ink-soft">
          Images: JPG, PNG, WebP, GIF or AVIF · Documents: PDF, ZIP, DOCX, XLSX, PPTX, CSV or TXT
          <br />
          Up to 5 MB per file. Uploaded files get a public URL you can copy and use anywhere.
        </p>
      </section>

      {queue.length > 0 ? (
        <div className="mt-3 rounded-xl border border-rule bg-white p-3.5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-soft">Uploads</p>
            {!uploading ? (
              <button
                type="button"
                className="text-xs font-semibold text-ink-soft hover:text-ink"
                onClick={() => setQueue([])}
              >
                Clear list
              </button>
            ) : null}
          </div>
          <ul className="mt-2 flex flex-col gap-1.5">
            {queue.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="min-w-0 break-all font-medium text-ink">
                  {item.name} <span className="font-normal text-ink-soft">({formatBytes(item.size)})</span>
                </span>
                {item.status === "uploading" ? <span className="text-ink-soft">Uploading…</span> : null}
                {item.status === "done" ? <span className="font-semibold text-green-700">Uploaded</span> : null}
                {item.status === "error" ? <span className="text-red-700">{item.error}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">Uploaded files</h2>
            <p className="mt-0.5 text-xs text-ink-soft">
              {files.length} file{files.length === 1 ? "" : "s"} · {formatBytes(totalBytes)} total
              {files.length > 0 && filtersActive ? ` · showing ${filtered.length}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search files…"
              aria-label="Search files"
              className="input w-48 sm:w-56"
            />
            <select
              value={folder}
              onChange={(event) => setFolder(event.target.value)}
              aria-label="Filter by folder"
              className="select w-auto"
            >
              <option value="all">All folders</option>
              {folders.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <div className="flex rounded-full border border-rule bg-white p-0.5" role="group" aria-label="Filter by type">
              {(
                [
                  { value: "all", label: "All" },
                  { value: "image", label: "Images" },
                  { value: "document", label: "Documents" },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTypeFilter(option.value)}
                  aria-pressed={typeFilter === option.value}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    typeFilter === option.value ? "bg-ink text-white" : "text-ink-soft hover:text-ink"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="card card-pad mt-4 text-center">
            {files.length === 0 ? (
              <>
                <p className="text-sm font-semibold text-ink">No files uploaded yet</p>
                <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-ink-soft">
                  Drop images or documents in the upload area above. Every uploaded file appears here
                  with a public URL you can copy into product images, dealer logos, banners, emails or
                  anywhere else.
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-ink">No files match your filters</p>
                <button type="button" onClick={clearFilters} className="btn btn-outline btn-sm mt-3">
                  Clear filters
                </button>
              </>
            )}
          </div>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((file) => (
              <li key={file.key} className="card flex flex-col overflow-hidden">
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative block aspect-[16/10] overflow-hidden border-b border-rule bg-mist"
                  title="Open file in a new tab"
                >
                  {file.kind === "image" ? (
                    <img
                      src={file.url}
                      alt={file.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full flex-col items-center justify-center gap-1 px-3 text-center">
                      <span className="font-laila text-2xl font-bold tracking-wide text-ink">
                        {file.format || "FILE"}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                        {file.kind === "document" ? "Document" : "File"}
                      </span>
                    </span>
                  )}
                  <span className="absolute left-2 top-2 rounded-full bg-ink/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                    {file.folder}
                  </span>
                </a>
                <div className="flex flex-1 flex-col gap-3 p-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink" title={file.name}>
                      {file.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-soft">
                      {file.format ? `${file.format} · ` : ""}
                      {formatBytes(file.size)} · {formatDate(file.uploadedAt)}
                    </p>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleCopy(file)}
                      className={`btn btn-sm ${copiedKey === file.key ? "btn-green" : "btn-dark"}`}
                    >
                      {copiedKey === file.key ? "Copied!" : "Copy URL"}
                    </button>
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline btn-sm"
                    >
                      Open
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleDelete(file)}
                      disabled={deletingKey === file.key}
                      className="btn btn-ghost btn-sm ml-auto text-red-700 hover:text-red-800"
                      aria-label={`Delete ${file.name}`}
                    >
                      {deletingKey === file.key ? "Deleting…" : "Delete"}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
