"use client";

import React from "react";
import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/Field";
import { formatRupiah } from "@/lib/format/idr";
import { DOCUMENT_LIMITS } from "@/lib/documents/limits";
import type { ItemEditorVariant } from "@/lib/documents/form-specs";

export type GenericItemRow = Record<string, string | number>;

export function createEmptyItem(variant: Exclude<ItemEditorVariant, null>): GenericItemRow {
  switch (variant) {
    case "qty-spec":
      return { name: "", spec: "", qty: 1, unit: "buah" };
    case "priced-spec":
      return { name: "", spec: "", qty: 1, unit: "buah", unitPrice: 0 };
    case "condition-spec":
      return { name: "", spec: "", qty: 1, unit: "buah", condition: "Baik" };
    case "nego":
      return { name: "", spec: "", qty: 1, unit: "buah", unitPrice: 0, requestedPrice: 0 };
    case "nego-final":
      return { name: "", spec: "", qty: 1, unit: "buah", initialPrice: 0, finalPrice: 0 };
    case "receipt-tt":
      return { name: "", position: "", detail: "", pph21: 0, received: 0 };
  }
}

export interface ItemEditorProps {
  variant: Exclude<ItemEditorVariant, null>;
  items: GenericItemRow[];
  onChange: (next: GenericItemRow[]) => void;
  fieldErrors: Record<string, string>;
  lockedFields?: Set<string>;
  readOnlyAll?: boolean;
}

function numVal(v: string | number | undefined): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function ItemEditor({
  variant,
  items,
  onChange,
  fieldErrors,
  lockedFields,
  readOnlyAll = false,
}: ItemEditorProps) {
  const isLocked = (field: string) => readOnlyAll || Boolean(lockedFields?.has(field));

  const updateRow = (idx: number, key: string, value: string | number) => {
    const next = items.map((row, i) => (i === idx ? { ...row, [key]: value } : row));
    onChange(next);
  };

  const addRow = () => {
    if (items.length >= DOCUMENT_LIMITS.ITEMS_MAX) return;
    onChange([...items, createEmptyItem(variant)]);
  };

  const removeRow = (idx: number) => {
    if (items.length <= DOCUMENT_LIMITS.ITEMS_MIN) return;
    onChange(items.filter((_, i) => i !== idx));
  };

  const grandTotal = items.reduce((sum, row) => {
    if (variant === "priced-spec") return sum + numVal(row.qty) * numVal(row.unitPrice);
    if (variant === "nego") return sum + numVal(row.qty) * numVal(row.requestedPrice);
    if (variant === "nego-final") return sum + numVal(row.qty) * numVal(row.finalPrice);
    if (variant === "receipt-tt") return sum + numVal(row.received);
    return sum;
  }, 0);

  const showTotal =
    variant === "priced-spec" ||
    variant === "nego" ||
    variant === "nego-final" ||
    variant === "receipt-tt";

  const totalLabel =
    variant === "nego"
      ? "Total Tawaran Madrasah/Sekolah"
      : variant === "receipt-tt"
        ? "Total Diterima"
        : "Grand Total";

  const inputClass = (err?: string, ro?: boolean) =>
    `w-full px-3 py-2 text-sm rounded-lg border transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
      err ? "border-error focus:border-error" : "border-neutral-300"
    } ${ro ? "bg-neutral-100 text-neutral-600 cursor-not-allowed" : "bg-white text-neutral-900"}`;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-neutral-900">
            {variant === "receipt-tt" ? "Daftar Penerima" : "Daftar Barang / Jasa"}{" "}
            <span className="text-neutral-400 font-normal">({items.length})</span>
          </h3>
          {fieldErrors.items && (
            <FieldError id="items-root-error" message={fieldErrors.items} />
          )}
        </div>
        {!readOnlyAll && (
          <Button
            variant="secondary"
            size="sm"
            onClick={addRow}
            disabled={items.length >= DOCUMENT_LIMITS.ITEMS_MAX}
          >
            + Tambah Baris
          </Button>
        )}
      </div>

      <div className="space-y-3">
        {items.map((row, idx) => {
          const err = (field: string) => fieldErrors[`items.${idx}.${field}`];

          if (variant === "receipt-tt") {
            return (
              <div
                key={idx}
                className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/60 grid grid-cols-1 sm:grid-cols-12 gap-3"
              >
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Nama Penerima <span className="text-error">*</span>
                  </label>
                  <input
                    type="text"
                    value={String(row.name ?? "")}
                    readOnly={isLocked("name")}
                    onChange={(e) => updateRow(idx, "name", e.target.value)}
                    className={inputClass(err("name"), isLocked("name"))}
                  />
                  <FieldError id={`items-${idx}-name`} message={err("name")} />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Jabatan <span className="text-error">*</span>
                  </label>
                  <input
                    type="text"
                    value={String(row.position ?? "")}
                    readOnly={isLocked("position")}
                    onChange={(e) => updateRow(idx, "position", e.target.value)}
                    className={inputClass(err("position"), isLocked("position"))}
                  />
                  <FieldError id={`items-${idx}-position`} message={err("position")} />
                </div>
                <div className="sm:col-span-5">
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Rincian Penerimaan
                  </label>
                  <input
                    type="text"
                    value={String(row.detail ?? "")}
                    readOnly={isLocked("detail")}
                    onChange={(e) => updateRow(idx, "detail", e.target.value)}
                    className={inputClass(err("detail"), isLocked("detail"))}
                  />
                  <FieldError id={`items-${idx}-detail`} message={err("detail")} />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    PPh 21 (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={DOCUMENT_LIMITS.AMOUNT_MAX}
                    value={numVal(row.pph21)}
                    readOnly={isLocked("pph21")}
                    onChange={(e) => updateRow(idx, "pph21", Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                    className={inputClass(err("pph21"), isLocked("pph21"))}
                  />
                  <FieldError id={`items-${idx}-pph21`} message={err("pph21")} />
                </div>
                <div className="sm:col-span-5">
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Diterima (Rp) <span className="text-error">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={DOCUMENT_LIMITS.AMOUNT_MAX}
                    value={numVal(row.received)}
                    readOnly={isLocked("received")}
                    onChange={(e) => updateRow(idx, "received", Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                    className={inputClass(err("received"), isLocked("received"))}
                  />
                  <FieldError id={`items-${idx}-received`} message={err("received")} />
                </div>
                <div className="sm:col-span-3 flex items-end justify-end">
                  {!readOnlyAll && items.length > 1 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeRow(idx)}
                      className="!text-error hover:!bg-error-light/60"
                    >
                      Hapus
                    </Button>
                  )}
                </div>
              </div>
            );
          }

          return (
            <div
              key={idx}
              className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/60 grid grid-cols-1 sm:grid-cols-12 gap-3"
            >
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-neutral-600 mb-1">
                  Nama Barang/Jasa <span className="text-error">*</span>
                </label>
                <input
                  type="text"
                  value={String(row.name ?? "")}
                  readOnly={isLocked("name")}
                  onChange={(e) => updateRow(idx, "name", e.target.value)}
                  className={inputClass(err("name"), isLocked("name"))}
                />
                <FieldError id={`items-${idx}-name`} message={err("name")} />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-neutral-600 mb-1">
                  Spesifikasi
                </label>
                <input
                  type="text"
                  value={String(row.spec ?? "")}
                  readOnly={isLocked("spec")}
                  onChange={(e) => updateRow(idx, "spec", e.target.value)}
                  className={inputClass(err("spec"), isLocked("spec"))}
                />
                <FieldError id={`items-${idx}-spec`} message={err("spec")} />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-neutral-600 mb-1">
                  Vol <span className="text-error">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={DOCUMENT_LIMITS.QTY_MAX}
                  value={numVal(row.qty)}
                  readOnly={isLocked("qty")}
                  onChange={(e) =>
                    updateRow(idx, "qty", Math.max(1, Math.floor(Number(e.target.value) || 1)))
                  }
                  className={inputClass(err("qty"), isLocked("qty"))}
                />
                <FieldError id={`items-${idx}-qty`} message={err("qty")} />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-neutral-600 mb-1">
                  Satuan <span className="text-error">*</span>
                </label>
                <input
                  type="text"
                  value={String(row.unit ?? "")}
                  readOnly={isLocked("unit")}
                  onChange={(e) => updateRow(idx, "unit", e.target.value)}
                  className={inputClass(err("unit"), isLocked("unit"))}
                />
                <FieldError id={`items-${idx}-unit`} message={err("unit")} />
              </div>

              {variant === "priced-spec" && (
                <>
                  <div className="sm:col-span-5">
                    <label className="block text-xs font-medium text-neutral-600 mb-1">
                      Harga Satuan (Rp) <span className="text-error">*</span>
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={DOCUMENT_LIMITS.AMOUNT_MAX}
                      value={numVal(row.unitPrice)}
                      readOnly={isLocked("unitPrice")}
                      onChange={(e) =>
                        updateRow(
                          idx,
                          "unitPrice",
                          Math.max(0, Math.floor(Number(e.target.value) || 0))
                        )
                      }
                      className={inputClass(err("unitPrice"), isLocked("unitPrice"))}
                    />
                    <FieldError id={`items-${idx}-unitPrice`} message={err("unitPrice")} />
                  </div>
                  <div className="sm:col-span-4 flex items-end">
                    <p className="text-xs text-neutral-600 pb-2">
                      Subtotal:{" "}
                      <strong className="text-neutral-900 tabular-nums">
                        {formatRupiah(numVal(row.qty) * numVal(row.unitPrice))}
                      </strong>
                    </p>
                  </div>
                </>
              )}

              {variant === "nego" && (
                <>
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-medium text-neutral-600 mb-1">
                      Harga Vendor (Rp) <span className="text-error">*</span>
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={DOCUMENT_LIMITS.AMOUNT_MAX}
                      value={numVal(row.unitPrice)}
                      readOnly={isLocked("unitPrice")}
                      onChange={(e) =>
                        updateRow(
                          idx,
                          "unitPrice",
                          Math.max(0, Math.floor(Number(e.target.value) || 0))
                        )
                      }
                      className={inputClass(err("unitPrice"), isLocked("unitPrice"))}
                    />
                    <FieldError id={`items-${idx}-unitPrice`} message={err("unitPrice")} />
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block text-xs font-medium text-neutral-600 mb-1">
                      Harga Tawaran (Rp) <span className="text-error">*</span>
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={DOCUMENT_LIMITS.AMOUNT_MAX}
                      value={numVal(row.requestedPrice)}
                      readOnly={isLocked("requestedPrice")}
                      onChange={(e) =>
                        updateRow(
                          idx,
                          "requestedPrice",
                          Math.max(0, Math.floor(Number(e.target.value) || 0))
                        )
                      }
                      className={inputClass(err("requestedPrice"), isLocked("requestedPrice"))}
                    />
                    <FieldError
                      id={`items-${idx}-requestedPrice`}
                      message={err("requestedPrice")}
                    />
                  </div>
                </>
              )}

              {variant === "nego-final" && (
                <>
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-medium text-neutral-600 mb-1">
                      Harga Awal (Rp) <span className="text-error">*</span>
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={DOCUMENT_LIMITS.AMOUNT_MAX}
                      value={numVal(row.initialPrice)}
                      readOnly={isLocked("initialPrice")}
                      onChange={(e) =>
                        updateRow(
                          idx,
                          "initialPrice",
                          Math.max(0, Math.floor(Number(e.target.value) || 0))
                        )
                      }
                      className={inputClass(err("initialPrice"), isLocked("initialPrice"))}
                    />
                    <FieldError
                      id={`items-${idx}-initialPrice`}
                      message={err("initialPrice")}
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block text-xs font-medium text-neutral-600 mb-1">
                      Harga Kesepakatan Final (Rp) <span className="text-error">*</span>
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={DOCUMENT_LIMITS.AMOUNT_MAX}
                      value={numVal(row.finalPrice)}
                      readOnly={isLocked("finalPrice")}
                      onChange={(e) =>
                        updateRow(
                          idx,
                          "finalPrice",
                          Math.max(0, Math.floor(Number(e.target.value) || 0))
                        )
                      }
                      className={inputClass(err("finalPrice"), isLocked("finalPrice"))}
                    />
                    <FieldError id={`items-${idx}-finalPrice`} message={err("finalPrice")} />
                  </div>
                </>
              )}

              {variant === "condition-spec" && (
                <div className="sm:col-span-9">
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    Kondisi Barang <span className="text-error">*</span>
                  </label>
                  <select
                    value={String(row.condition ?? "Baik")}
                    disabled={isLocked("condition")}
                    onChange={(e) => updateRow(idx, "condition", e.target.value)}
                    className={inputClass(err("condition"), isLocked("condition"))}
                  >
                    <option value="Baik">Baik</option>
                    <option value="Rusak">Rusak</option>
                    <option value="Kurang">Kurang</option>
                  </select>
                  <FieldError id={`items-${idx}-condition`} message={err("condition")} />
                </div>
              )}

              <div
                className={`${
                  variant === "qty-spec" ? "sm:col-span-12" : "sm:col-span-3"
                } flex items-end justify-end`}
              >
                {!readOnlyAll && items.length > 1 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeRow(idx)}
                    className="!text-error hover:!bg-error-light/60"
                  >
                    Hapus Baris
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {showTotal && (
        <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-primary-light/70 border border-primary/20">
          <span className="text-sm font-semibold text-primary-900">{totalLabel}</span>
          <span className="text-lg font-bold text-primary-700 tabular-nums">
            {formatRupiah(grandTotal, { withSpace: true })}
          </span>
        </div>
      )}
    </div>
  );
}
