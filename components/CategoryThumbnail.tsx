import CategoryArt from "@/components/CategoryArt";
import type { ArtKey } from "@/lib/catalog";

type CategoryVisual = {
  art: ArtKey;
  thumbnailUrl?: string | null;
  iconUrl?: string | null;
  name?: string;
};

export default function CategoryThumbnail({
  category,
  className = "",
  eager = false,
}: {
  category: CategoryVisual;
  className?: string;
  eager?: boolean;
}) {
  if (category.thumbnailUrl) {
    return (
      <div className={`overflow-hidden bg-mist ${className}`}>
        <img
          src={category.thumbnailUrl}
          alt={category.name ? `${category.name} category` : ""}
          className="h-full w-full object-cover"
          loading={eager ? "eager" : "lazy"}
        />
      </div>
    );
  }
  return <CategoryArt art={category.art} className={className} />;
}

export function CategoryIcon({
  category,
  size = "md",
  className = "",
}: {
  category: CategoryVisual;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  if (!category.iconUrl) return null;
  const box = size === "lg" ? "h-11 w-11" : size === "sm" ? "h-6 w-6" : "h-8 w-8";
  return (
    <span
      className={`inline-flex ${box} shrink-0 items-center justify-center overflow-hidden rounded-lg border border-rule bg-white ${className}`}
    >
      <img
        src={category.iconUrl}
        alt={category.name ? `${category.name} icon` : ""}
        className="h-full w-full object-contain p-0.5"
        loading="lazy"
      />
    </span>
  );
}
