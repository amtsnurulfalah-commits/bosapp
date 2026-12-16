"use client";

import React, { useEffect, useState } from "react";

export const SESSION_DURATION_SECONDS = 7200;

export function formatSessionRemaining(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  if (clamped >= 3600) {
    const hours = Math.floor(clamped / 3600);
    const minutes = Math.floor((clamped % 3600) / 60);
    return `${hours}j ${minutes}m`;
  }
  const minutes = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${minutes}m ${secs}d`;
}

export function formatSessionRemainingLong(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  if (clamped >= 3600) {
    const hours = Math.floor(clamped / 3600);
    const minutes = Math.floor((clamped % 3600) / 60);
    return `${hours} jam ${minutes} menit`;
  }
  const minutes = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${minutes} menit ${secs} detik`;
}

export interface SessionMeterProps {
  expiresAtIso: string;
  onExpired?: () => void;
}

export function SessionMeter({ expiresAtIso, onExpired }: SessionMeterProps) {
  const computeRemaining = () => {
    const diffMs = new Date(expiresAtIso).getTime() - Date.now();
    return Math.max(0, Math.floor(diffMs / 1000));
  };

  const [remaining, setRemaining] = useState<number>(computeRemaining);

  useEffect(() => {
    setRemaining(computeRemaining());
    let expiredNotified = false;

    const timer = setInterval(() => {
      const next = computeRemaining();
      setRemaining(next);
      if (next <= 0 && !expiredNotified) {
        expiredNotified = true;
        onExpired?.();
      }
    }, 1000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAtIso]);

  const ratio = Math.min(100, Math.max(0, (remaining / SESSION_DURATION_SECONDS) * 100));
  const barColor =
    remaining <= 300
      ? "bg-error"
      : remaining <= 1800
        ? "bg-warning"
        : "bg-success";

  const textColor =
    remaining <= 300
      ? "text-error"
      : remaining <= 1800
        ? "text-warning"
        : "text-neutral-600";

  return (
    <div className="mt-3 pt-2.5 border-t border-neutral-100">
      <div className="flex items-center justify-between text-[11px] mb-1.5">
        <span className="text-neutral-500 font-medium">Sisa sesi</span>
        <span className={`font-semibold tabular-nums ${textColor}`}>
          {formatSessionRemaining(remaining)}
        </span>
      </div>
      <div
        className="h-1.5 w-full rounded-full bg-neutral-200/80 overflow-hidden"
        role="progressbar"
        aria-label="Sisa waktu sesi"
        aria-valuemin={0}
        aria-valuemax={SESSION_DURATION_SECONDS}
        aria-valuenow={remaining}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${ratio}%` }}
        />
      </div>
    </div>
  );
}
