export type UploadFolder = "products" | "dealers" | "categories" | "uploads";

export const UPLOAD_FOLDERS: UploadFolder[] = ["products", "dealers", "categories", "uploads"];

export const IMAGE_ACCEPT_ATTRIBUTE = "image/jpeg,image/png,image/webp,image/gif,image/avif";

export const UPLOAD_ACCEPT_ATTRIBUTE = `${IMAGE_ACCEPT_ATTRIBUTE},application/pdf,.zip,.docx,.xlsx,.pptx,.csv,.txt`;

export const IMAGE_FORMAT_HINT = "JPG, PNG, WebP, GIF or AVIF";

export const FILE_FORMAT_HINT = "Images (JPG, PNG, WebP, GIF, AVIF) · Documents (PDF, ZIP, DOCX, XLSX, PPTX, CSV, TXT)";

export const DEFAULT_MAX_IMAGE_UPLOAD_MB = 5;

export const DOCUMENT_EXTENSIONS = ["pdf", "zip", "docx", "xlsx", "pptx", "csv", "txt"] as const;

export type DocumentExtension = (typeof DOCUMENT_EXTENSIONS)[number];

export type UploadFileKind = "image" | "document";

export function normalizeUploadFolder(folder: unknown): UploadFolder {
  return typeof folder === "string" && (UPLOAD_FOLDERS as string[]).includes(folder)
    ? (folder as UploadFolder)
    : "uploads";
}
