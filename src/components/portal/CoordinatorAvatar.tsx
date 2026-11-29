"use client";

import { useEffect, useRef, useState } from "react";

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function CoordinatorAvatar({
  src,
  alt,
}: {
  src: string;
  alt: string;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(!src);

  useEffect(() => {
    setFailed(!src);
    const img = imgRef.current;
    if (src && img && img.complete && img.naturalWidth === 0) {
      setFailed(true);
    }
  }, [src]);

  if (failed) {
    return (
      <div
        aria-label={alt}
        className="mx-auto grid size-24 place-items-center rounded-full border-2 border-sky bg-night font-display text-2xl font-black tracking-wider text-sky ring-2 ring-sky/35 select-none"
      >
        {getInitials(alt)}
      </div>
    );
  }

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="mx-auto size-24 rounded-full border-2 border-sky bg-night object-cover ring-2 ring-sky/35"
    />
  );
}
