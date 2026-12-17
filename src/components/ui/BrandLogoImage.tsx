"use client";

import React, { useEffect, useState } from "react";

export interface BrandLogoImageProps {
  src: string | null | undefined;
  alt: string;
  fallbackText: string;
  imgClassName?: string;
  fallbackClassName?: string;
}

/**
 * Logo brand/navigasi dengan fallback otomatis ke inisial jika gambar gagal dimuat.
 * Sengaja TIDAK membuka Lightbox agar klik pada logo tetap menjalankan navigasi Link.
 */
export function BrandLogoImage({
  src,
  alt,
  fallbackText,
  imgClassName = "w-full h-full object-contain p-1",
  fallbackClassName = "",
}: BrandLogoImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <span className={fallbackClassName}>{fallbackText}</span>;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={imgClassName}
    />
  );
}
