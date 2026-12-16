"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import type { DocumentType } from "@/lib/documents/types";
import { listReferenceDocumentsAction } from "@/app/app/dokumen/[type]/actions";

export const MANUAL_REF_VALUE = "__manual__";

export interface ReferenceFieldProps {
  id: string;
  label: string;
  sourceType: DocumentType;
  selectedId: string;
  manualValue: string;
  copyEnabled: boolean;
  infoText?: string;
  disabled?: boolean;
  onSelectId: (nextId: string) => void;
  onManualChange: (nextManual: string) => void;
  onToggleCopy: (enabled: boolean) => void;
}

export function ReferenceField({
  id,
  label,
  sourceType,
  selectedId,
  manualValue,
  copyEnabled,
  infoText,
  disabled = false,
  onSelectId,
  onManualChange,
  onToggleCopy,
}: ReferenceFieldProps) {
  const { data: options = [], isLoading } = useQuery({
    queryKey: ["ref-docs", sourceType],
    queryFn: async () => {
      const res = await listReferenceDocumentsAction(sourceType);
      return res.ok ? res.data : [];
    },
  });

  const isManual = selectedId === MANUAL_REF_VALUE || (!selectedId && Boolean(manualValue));
  const selectValue = isManual ? MANUAL_REF_VALUE : selectedId;
  const selectedOption = options.find((o) => o.id === selectedId);

  return (
    <div className="p-4 rounded-xl border border-primary/20 bg-primary-light/30 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-neutral-800">
          {label}
        </label>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={copyEnabled}
            disabled={disabled}
            onChange={(e) => onToggleCopy(e.target.checked)}
            className="rounded border-neutral-300 text-primary focus:ring-primary"
          />
          Salin data dari dokumen terpilih
        </label>
      </div>

      <select
        id={id}
        value={selectValue}
        disabled={disabled || isLoading}
        onChange={(e) => {
          const val = e.target.value;
          onSelectId(val);
          if (val !== MANUAL_REF_VALUE) {
            onManualChange("");
          }
        }}
        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
      >
        <option value="">
          {isLoading ? "Memuat daftar dokumen acuan..." : "— Tidak memilih acuan —"}
        </option>
        {options.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.documentNumber} — {opt.date}
            {opt.supplierName ? ` — ${opt.supplierName}` : ""}
          </option>
        ))}
        <option value={MANUAL_REF_VALUE}>Lainnya (isi manual)…</option>
      </select>

      {isManual && (
        <input
          type="text"
          value={manualValue}
          disabled={disabled}
          maxLength={120}
          placeholder="Ketik nomor dokumen acuan di luar sistem..."
          onChange={(e) => onManualChange(e.target.value)}
          className="w-full px-3.5 py-2 text-sm rounded-xl border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        />
      )}

      {(infoText || selectedOption) && !isManual && (
        <p className="text-xs text-primary-800 font-medium">
          Acuan:{" "}
          <span className="font-mono">
            {infoText || `${selectedOption?.documentNumber} • ${selectedOption?.date}`}
          </span>
        </p>
      )}
    </div>
  );
}
