"use client";

import React from "react";
import { IconAlertTriangle, IconCheckCircle, IconClose, IconInfo } from "./Icons";

export type ToastKind = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  message: string;
  kind: ToastKind;
}

interface ToastProps {
  item: ToastItem;
  onClose: (id: string) => void;
}

const STYLE_MAP: Record<
  ToastKind,
  { iconWrap: string; bar: string; role: "status" | "alert" }
> = {
  success: {
    iconWrap: "bg-success-light text-success",
    bar: "bg-success",
    role: "status",
  },
  error: {
    iconWrap: "bg-error-light text-error",
    bar: "bg-error",
    role: "alert",
  },
  info: {
    iconWrap: "bg-info-light text-info",
    bar: "bg-info",
    role: "status",
  },
};

export function Toast({ item, onClose }: ToastProps) {
  const style = STYLE_MAP[item.kind];

  return (
    <div
      role={style.role}
      className="relative overflow-hidden bg-white border border-neutral-200/90 rounded-2xl shadow-lg w-full max-w-sm animate-slide-up pointer-events-auto"
    >
      <div className="p-3.5 pr-12 sm:pr-10 flex items-start gap-3">
        <span
          className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center ${style.iconWrap}`}
        >
          {item.kind === "success" && <IconCheckCircle className="w-4 h-4" />}
          {item.kind === "error" && <IconAlertTriangle className="w-4 h-4" />}
          {item.kind === "info" && <IconInfo className="w-4 h-4" />}
        </span>
        <p className="text-sm text-neutral-800 leading-snug pt-1 break-words">{item.message}</p>
        <button
          type="button"
          onClick={() => onClose(item.id)}
          aria-label="Tutup notifikasi"
          className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 inline-flex items-center justify-center p-1 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors"
        >
          <IconClose className="w-4 h-4" />
        </button>
      </div>
      <div className="h-1 w-full bg-neutral-100">
        <div className={`h-full animate-toastbar ${style.bar}`} />
      </div>
    </div>
  );
}
