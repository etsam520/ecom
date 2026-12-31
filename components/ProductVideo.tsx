import { parseProductVideo } from "@/lib/product-media";

export default function ProductVideo({
  url,
  title,
  poster,
}: {
  url: string;
  title: string;
  poster?: string;
}) {
  const video = parseProductVideo(url);
  if (!video) return null;

  if (video.kind === "embed") {
    return (
      <section aria-label="Product video">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-soft">
            Product video
          </p>
          <a
            href={video.watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-ink underline underline-offset-4 hover:text-ink-soft"
          >
            Watch on {video.providerLabel} ↗
          </a>
        </div>
        <div className="mt-2 aspect-video w-full overflow-hidden border border-rule bg-ink">
          <iframe
            src={video.embedUrl}
            title={`${title} — product video`}
            className="h-full w-full"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      </section>
    );
  }

  if (video.kind === "file") {
    return (
      <section aria-label="Product video">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-soft">
            Product video
          </p>
          <a
            href={video.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-ink underline underline-offset-4 hover:text-ink-soft"
          >
            Open video link ↗
          </a>
        </div>
        <video
          controls
          playsInline
          preload="metadata"
          poster={poster || undefined}
          className="mt-2 aspect-video w-full border border-rule bg-ink"
        >
          <source src={video.url} />
          <p className="p-4 text-sm text-white">
            Your browser cannot play this video.{" "}
            <a href={video.url} target="_blank" rel="noopener noreferrer" className="underline">
              Open video link
            </a>
          </p>
        </video>
      </section>
    );
  }

  return (
    <section aria-label="Product video">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-rule bg-white p-4">
        <div className="min-w-0">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-soft">
            Product video
          </p>
          <p className="mt-1 text-sm font-semibold text-ink">
            Watch this product video on <span className="break-all">{video.label}</span>
          </p>
        </div>
        <a
          href={video.url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-outline btn-sm shrink-0"
        >
          View video link ↗
        </a>
      </div>
    </section>
  );
}
