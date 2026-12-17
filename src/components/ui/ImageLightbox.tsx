"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconAlertTriangle, IconClose } from "./Icons";
import { Spinner } from "./Spinner";

export interface ImageLightboxProps {
  open: boolean;
  src: string | null;
  alt: string;
  caption?: string;
  onClose: () => void;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

export function ImageLightbox({
  open,
  src,
  alt,
  caption,
  onClose,
}: ImageLightboxProps) {
  const [mounted, setMounted] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(
    null
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset state & deteksi gambar yang sudah berada di browser cache secara sinkron
  useEffect(() => {
    if (!open || !src) return;
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setDragging(false);

    const imgEl = imgRef.current;
    if (imgEl && imgEl.complete) {
      if (imgEl.naturalWidth > 0) {
        setLoaded(true);
        setFailed(false);
      } else {
        setLoaded(true);
        setFailed(true);
      }
    } else {
      setLoaded(false);
      setFailed(false);
    }
  }, [open, src]);

  const handleZoomIn = useCallback(() => {
    setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((prev) => {
      const next = Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2)));
      if (next <= 1) {
        setOffset({ x: 0, y: 0 });
      }
      return next;
    });
  }, []);

  const handleResetZoom = useCallback(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const handleToggleDoubleClick = () => {
    if (zoom > 1) {
      handleResetZoom();
    } else {
      setZoom(2);
    }
  };

  // Kunci scroll body, focus trap Tab/Shift+Tab, focus restore, & shortcut keyboard
  useEffect(() => {
    if (!open) return;

    prevFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 10);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        handleZoomIn();
        return;
      }
      if (event.key === "-") {
        event.preventDefault();
        handleZoomOut();
        return;
      }
      if (event.key === "0") {
        event.preventDefault();
        handleResetZoom();
        return;
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      prevFocusRef.current?.focus?.();
    };
  }, [open, onClose, handleZoomIn, handleZoomOut, handleResetZoom]);

  if (!mounted || !open || !src) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ox: offset.x,
      oy: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset({
      x: dragStartRef.current.ox + dx,
      y: dragStartRef.current.oy + dy,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
    dragStartRef.current = null;
  };

  const displayCaption = caption || alt;

  const content = (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={displayCaption || "Pratinjau gambar"}
      className="no-print fixed inset-0 z-[70] h-screen supports-[height:100dvh]:h-[100dvh] w-full flex flex-col bg-neutral-950/88 backdrop-blur-md animate-fade-in select-none overflow-hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      {/* Toolbar atas — responsif nol overflow hingga layar 320px */}
      <div className="shrink-0 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 py-2.5 sm:py-3 bg-neutral-950/60 border-b border-white/10 text-white">
        <p className="text-xs sm:text-sm font-medium text-neutral-100 truncate min-w-0 flex-1">
          {displayCaption}
        </p>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
          <div className="inline-flex items-center rounded-xl bg-white/10 border border-white/15 p-0.5">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= MIN_ZOOM || failed}
              aria-label="Perkecil gambar"
              title="Perkecil (-)"
              className="!min-h-[36px] !min-w-[36px] sm:!min-h-[38px] sm:!min-w-[38px] px-2 rounded-lg text-sm font-semibold text-white hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              &minus;
            </button>
            <button
              type="button"
              onClick={handleResetZoom}
              disabled={failed}
              aria-label="Reset zoom ke 100%"
              title="Reset ke 100% (0)"
              className="!min-h-[36px] !min-w-[48px] sm:!min-h-[38px] px-2 rounded-lg text-xs font-semibold tabular-nums text-neutral-100 hover:bg-white/15 disabled:opacity-40 transition-colors text-center"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= MAX_ZOOM || failed}
              aria-label="Perbesar gambar"
              title="Perbesar (+)"
              className="!min-h-[36px] !min-w-[36px] sm:!min-h-[38px] sm:!min-w-[38px] px-2 rounded-lg text-sm font-semibold text-white hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              +
            </button>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau gambar"
            title="Tutup (Esc)"
            className="inline-flex items-center justify-center !min-h-[38px] !min-w-[38px] w-10 h-10 rounded-xl bg-white/10 border border-white/15 text-white hover:bg-white/20 transition-colors"
          >
            <IconClose className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Area Kanvas Gambar — touch-none mencegah konflik scroll/pull-to-refresh saat pan */}
      <div
        className={`flex-1 min-h-0 flex items-center justify-center p-3 sm:p-8 overflow-hidden touch-none ${
          zoom > 1 ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
        }`}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {!loaded && !failed && (
          <div className="flex flex-col items-center gap-3 text-neutral-300">
            <Spinner size="md" />
            <span className="text-xs">Memuat gambar...</span>
          </div>
        )}

        {failed ? (
          <div className="max-w-sm rounded-2xl bg-neutral-900/90 border border-white/15 p-6 text-center text-neutral-200 space-y-2">
            <div className="w-10 h-10 mx-auto rounded-xl bg-error/20 text-error-light flex items-center justify-center">
              <IconAlertTriangle className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold">Gambar tidak dapat dimuat</p>
            <p className="text-xs text-neutral-400">
              Berkas gambar tidak tersedia atau Anda tidak memiliki akses untuk
              membukanya.
            </p>
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={imgRef}
            src={src}
            alt={alt}
            draggable={false}
            onLoad={() => setLoaded(true)}
            onError={() => {
              setLoaded(true);
              setFailed(true);
            }}
            onDoubleClick={handleToggleDoubleClick}
            style={{
              transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})`,
              transition: dragging ? "none" : "transform 160ms cubic-bezier(0.16, 1, 0.3, 1)",
            }}
            className={`max-h-[calc(100dvh-7.5rem)] max-w-[calc(100vw-1.5rem)] sm:max-w-[calc(100vw-4rem)] object-contain rounded-xl shadow-2xl bg-white/5 ${
              loaded ? "opacity-100" : "opacity-0 absolute pointer-events-none"
            }`}
          />
        )}
      </div>

      {/* Petunjuk singkat bawah */}
      <div className="shrink-0 px-3 py-2 text-center text-[11px] text-neutral-400 bg-neutral-950/40 truncate">
        Ketuk 2x untuk zoom &middot; Seret saat diperbesar &middot; Esc untuk tutup
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
