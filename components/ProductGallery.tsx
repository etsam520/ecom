"use client";

import { useState } from "react";
import ProductMedia from "@/components/ProductMedia";

export default function ProductGallery({
  product,
  images,
}: {
  product: { name: string; imageUrl: string; categorySlug: string };
  images: string[];
}) {
  const [active, setActive] = useState(0);

  if (images.length === 0) {
    return (
      <ProductMedia
        product={product}
        className="aspect-[16/11] w-full overflow-hidden border border-rule"
      />
    );
  }

  const current = Math.min(active, images.length - 1);
  const hasMultiple = images.length > 1;
  const total = images.length;

  function showPrevious() {
    setActive((index) => (index - 1 + total) % total);
  }

  function showNext() {
    setActive((index) => (index + 1) % total);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[16/11] w-full overflow-hidden border border-rule bg-mist">
        <img
          key={images[current]}
          src={images[current]}
          alt={
            hasMultiple
              ? `${product.name} — image ${current + 1} of ${total}`
              : product.name
          }
          className="h-full w-full object-cover"
          loading="eager"
        />
        {hasMultiple ? (
          <>
            <button
              type="button"
              onClick={showPrevious}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center border border-rule bg-white/95 text-ink transition-colors hover:bg-white"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={showNext}
              aria-label="Next image"
              className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center border border-rule bg-white/95 text-ink transition-colors hover:bg-white"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        ) : null}
      </div>

      {hasMultiple ? (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5" role="group" aria-label="Product images">
          {images.map((image, index) => {
            const selected = index === current;
            return (
              <button
                key={`${image}-${index}`}
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Show image ${index + 1}`}
                aria-current={selected ? "true" : undefined}
                className={`aspect-[4/3] overflow-hidden border-2 bg-mist transition-colors ${
                  selected ? "border-ink" : "border-rule hover:border-ink/60"
                }`}
              >
                <img
                  src={image}
                  alt=""
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
