import type { Metadata } from "next";
import FileLibrary from "@/components/admin/FileLibrary";
import { StorageError, isFileStorageConfigured, listStoredFiles, type StoredFile } from "@/lib/storage";

export const metadata: Metadata = {
  title: "File library",
};

export const dynamic = "force-dynamic";

export default async function AdminFilesPage() {
  const configured = isFileStorageConfigured();
  let files: StoredFile[] = [];
  let loadError: string | null = null;

  if (configured) {
    try {
      files = await listStoredFiles();
    } catch (error) {
      loadError =
        error instanceof StorageError ? error.message : "The file library could not be loaded right now. Please try again.";
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[clamp(26px,3vw,36px)]">File library</h1>
          <p className="lead mt-2">
            Upload images and documents once, then copy the public URL wherever you need it —
            product images, dealer logos, cover banners, emails or external pages.
          </p>
        </div>
      </div>

      {!configured ? (
        <div className="alert alert-error mt-6" role="alert">
          File storage is not configured. Set <span className="font-mono">AWS_ENDPOINT_URL_S3</span>,{" "}
          <span className="font-mono">AWS_ACCESS_KEY_ID</span>,{" "}
          <span className="font-mono">AWS_SECRET_ACCESS_KEY</span> and{" "}
          <span className="font-mono">S3_BUCKET</span> in the environment to enable uploads.
        </div>
      ) : (
        <FileLibrary initialFiles={files} initialError={loadError} />
      )}
    </div>
  );
}
