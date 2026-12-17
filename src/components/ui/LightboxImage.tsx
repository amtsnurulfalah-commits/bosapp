"use client";

import React, { useEffect, useRef, useState } from "react";
import { ImageLightbox } from "./ImageLightbox";

export interface LightboxImageProps {
  src: string;
  alt: string;
  caption?: string;
  imgClassName?: string;
  wrapperClassName?: string;
  fallbackText?: string;
  hideFallbackOnPrint?: boolean;
}

export function LightboxImage({
  src,
  alt,
  caption,
  imgClassName = "w-full h-full object-contain",
  wrapperClassName = "",
  fallbackText = "Gambar tidak tersedia",
  hideFallbackOnPrint = false,
}: LightboxImageProps) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setFailed(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth === 0) {
      setFailed(true);
    }
  }, [src]);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center text-center text-[11px] text-neutral-400 px-2 ${
          hideFallbackOnPrint ? "no-print" : ""
        } ${wrapperClassName}`}
      >
        <span>{fallbackText}</span>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Perbesar ${caption || alt}`}
        title="Klik untuk memperbesar"
        className={`group relative max-w-full inline-flex items-center justify-center cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${wrapperClassName}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          className={imgClassName}
        />
        <span
          aria-hidden="true"
          className="no-print pointer-events-none absolute inset-0 rounded-[inherit] bg-neutral-900/0 group-hover:bg-neutral-900/15 transition-colors flex items-center justify-center"
        >
          <span className="opacity-0 group-hover:opacity-100 transition-opacity px-2 py-0.5 rounded-full bg-neutral-900/75 text-white text-[10px] font-semibold shadow-sm">
            Perbesar
          </span>
        </span>
      </button>

      <ImageLightbox
        open={open}
        src={src}
        alt={alt}
        caption={caption}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
