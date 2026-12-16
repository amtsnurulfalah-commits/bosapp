"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardBody, CardFooter } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { SuggestField, TextField, TextareaField } from "@/components/ui/Field";
import { useToast } from "@/components/ui/toast-host";
import { DOCUMENT_TYPE_META, type DocumentType } from "@/lib/documents/types";
import { FORM_SPECS, type ReferenceFieldSpec } from "@/lib/documents/form-specs";
import {
  computeBusinessDeadline,
  documentPayloadSchema,
  type DocumentPayload,
} from "@/lib/documents/schemas";
import { terbilangRupiah } from "@/lib/format/terbilang";
import { zodToFieldErrors } from "@/lib/zod/tenant";
import type { SupplierSuggestion } from "@/lib/documents/queries";
import {
  createEmptyItem,
  ItemEditor,
  type GenericItemRow,
} from "./ItemEditor";
import { MANUAL_REF_VALUE, ReferenceField } from "./ReferenceField";
import {
  createDocumentAction,
  resolveAutofillAction,
  updateDocumentAction,
} from "@/app/app/dokumen/[type]/actions";

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export interface InitialRefParam {
  sourceType: DocumentType;
  sourceId: string;
}

export interface DocumentFormProps {
  type: DocumentType;
  mode: "create" | "edit";
  documentId?: string;
  documentNumber?: string;
  initialData?: DocumentPayload;
  initialRef?: InitialRefParam;
  suppliers: SupplierSuggestion[];
  isReadOnly?: boolean;
}

export function DocumentForm({
  type,
  mode,
  documentId,
  documentNumber,
  initialData,
  initialRef,
  suppliers,
  isReadOnly = false,
}: DocumentFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const spec = FORM_SPECS[type];
  const meta = DOCUMENT_TYPE_META[type];

  const [values, setValues] = useState<Record<string, string | number>>(() => {
    const base: Record<string, string | number> = {
      date: todayIso(),
      bookkeepingDate: todayIso(),
      amount: 0,
    };
    if (initialData) {
      for (const [k, v] of Object.entries(initialData)) {
        if (k !== "items" && (typeof v === "string" || typeof v === "number")) {
          base[k] = v;
        }
      }
    }
    return base;
  });

  const [items, setItems] = useState<GenericItemRow[]>(() => {
    if (!spec.itemEditor) return [];
    if (initialData && "items" in initialData && Array.isArray(initialData.items)) {
      return initialData.items as unknown as GenericItemRow[];
    }
    return [createEmptyItem(spec.itemEditor)];
  });

  const [copyEnabled, setCopyEnabled] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const refSpec of spec.references ?? []) {
      init[refSpec.idField] = true;
    }
    return init;
  });

  const [refInfoText, setRefInfoText] = useState<Record<string, string>>({});
  const [lockedScalarFields, setLockedScalarFields] = useState<Set<string>>(() => new Set());
  const [lockedItemFields, setLockedItemFields] = useState<Set<string>>(() => new Set());
  const [expectedReceiptAmount, setExpectedReceiptAmount] = useState<number | null>(null);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const supplierNames = useMemo(() => suppliers.map((s) => s.name), [suppliers]);
  const supplierAddressMap = useMemo(
    () => new Map(suppliers.map((s) => [s.name.toLowerCase(), s.address])),
    [suppliers]
  );

  const unlockAll = useCallback(() => {
    setLockedScalarFields(new Set());
    setLockedItemFields(new Set());
  }, []);

  const triggerAutofill = useCallback(
    async (refSpec: ReferenceFieldSpec, sourceId: string) => {
      if (!sourceId || sourceId === MANUAL_REF_VALUE) {
        unlockAll();
        setExpectedReceiptAmount(null);
        setRefInfoText((prev) => ({ ...prev, [refSpec.idField]: "" }));
        return;
      }

      try {
        const res = await resolveAutofillAction(type, refSpec.sourceType, sourceId);
        if (!res.ok || !res.data) return;
        const data = res.data;

        setRefInfoText((prev) => ({
          ...prev,
          [refSpec.idField]: `${data.sourceNumber} • ${data.sourceDate}${
            data.negotiated ? " (Revisi)" : ""
          }`,
        }));

        if (typeof data.scalarFields._expectedReceiptAmount === "number") {
          setExpectedReceiptAmount(data.scalarFields._expectedReceiptAmount);
        }

        setValues((prev) => {
          const next = { ...prev };
          for (const [k, v] of Object.entries(data.scalarFields)) {
            if (!k.startsWith("_")) {
              next[k] = v;
            }
          }
          if (data.substitutedRefField && data.substitutedRefId) {
            next[data.substitutedRefField] = data.substitutedRefId;
          }
          return next;
        });

        if (data.items && data.items.length > 0) {
          setItems(data.items);
        }

        setLockedScalarFields(new Set(data.lockedScalarFields));
        setLockedItemFields(new Set(data.lockedItemFields));
        showToast(data.toastMessage, "info");
      } catch {
        // Biarkan form tetap dapat diisi manual bila autofill gagal
      }
    },
    [showToast, type, unlockAll]
  );

  // Terapkan ?ref=<sourceType>:<sourceId> dari tombol "+ tahap" pada WorkflowStrip
  const initialRefApplied = useRef(false);
  useEffect(() => {
    if (initialRefApplied.current || mode !== "create" || !initialRef) return;
    const matchSpec = (spec.references ?? []).find(
      (r) => r.sourceType === initialRef.sourceType
    );
    if (!matchSpec) return;

    initialRefApplied.current = true;
    setValues((prev) => ({ ...prev, [matchSpec.idField]: initialRef.sourceId }));
    void triggerAutofill(matchSpec, initialRef.sourceId);
  }, [initialRef, mode, spec.references, triggerAutofill]);

  const setField = (name: string, val: string | number) => {
    setValues((prev) => {
      const next = { ...prev, [name]: val };
      if (name === "supplierName" || name === "vendorName") {
        const addrKey = name === "supplierName" ? "supplierAddress" : "vendorLocation";
        const currentAddr = String(prev[addrKey] ?? "").trim();
        const foundAddr = supplierAddressMap.get(String(val).trim().toLowerCase());
        if (!currentAddr && foundAddr) {
          next[addrKey] = foundAddr;
        }
      }
      return next;
    });
  };

  const amountPreviewWords = useMemo(() => {
    if (type !== "Kuitansi") return "";
    const n = Math.floor(Number(values.amount) || 0);
    return n > 0 ? terbilangRupiah(n) : "";
  }, [type, values.amount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) {
      showToast("Akun sekolah sedang dalam mode hanya-baca.", "error");
      return;
    }

    const payload: Record<string, unknown> = {
      type,
      ...values,
    };

    // Bersihkan sentinel __manual__ agar tidak terkirim sebagai UUID
    for (const refSpec of spec.references ?? []) {
      if (payload[refSpec.idField] === MANUAL_REF_VALUE) {
        payload[refSpec.idField] = "";
      }
    }

    for (const f of spec.fields) {
      if (f.kind === "deadline" && f.deadlineBusinessDays) {
        payload[f.name] = computeBusinessDeadline(
          String(values.date ?? ""),
          f.deadlineBusinessDays
        );
      }
    }

    if (spec.itemEditor) {
      payload.items = items;
    }

    const parsed = documentPayloadSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(zodToFieldErrors(parsed.error));
      showToast("Mohon periksa isian formulir yang ditandai merah.", "error");
      return;
    }

    // Validasi klien STT: total Diterima wajib sama dengan jumlah Kuitansi acuan [seksi 8.4]
    if (
      parsed.data.type === "SuratTandaTerima" &&
      parsed.data.refReceiptId &&
      expectedReceiptAmount !== null
    ) {
      const totalReceived = parsed.data.items.reduce((sum, it) => sum + it.received, 0);
      if (totalReceived !== expectedReceiptAmount) {
        const msg = `Total Diterima (Rp${totalReceived.toLocaleString("id-ID")}) wajib sama dengan jumlah Kuitansi acuan (Rp${expectedReceiptAmount.toLocaleString("id-ID")}).`;
        setFieldErrors({ items: msg });
        showToast(msg, "error");
        return;
      }
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res =
        mode === "create"
          ? await createDocumentAction(type, parsed.data)
          : await updateDocumentAction(type, documentId!, parsed.data);

      if (!res.ok) {
        if (res.error.fieldErrors) setFieldErrors(res.error.fieldErrors);
        showToast(res.error.message, "error");
        if (res.error.code === "PROFILE_REQUIRED") {
          router.push("/app/pengaturan");
        }
        return;
      }

      void Promise.all([
        queryClient.invalidateQueries({ queryKey: ["documents", type] }),
        queryClient.invalidateQueries({ queryKey: ["ref-docs", type] }),
        queryClient.invalidateQueries({ queryKey: ["suppliers"] }),
      ]);

      showToast(
        mode === "create"
          ? `${meta.label} (${res.data.documentNumber}) berhasil dibuat.`
          : `${meta.label} (${res.data.documentNumber}) berhasil diperbarui.`,
        "success"
      );
      window.dispatchEvent(new Event("bosapp:nav-start"));
      router.push(`/app/dokumen/${type}`);
    } catch {
      showToast("Terjadi gangguan jaringan saat menyimpan dokumen.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Card>
        <CardBody className="space-y-6">
          {mode === "edit" && documentNumber && (
            <div className="px-4 py-3 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between text-xs">
              <span className="text-neutral-500">Nomor Dokumen (tetap saat edit)</span>
              <span className="font-mono font-semibold text-neutral-900">
                {documentNumber}
              </span>
            </div>
          )}

          {/* Komponen acuan lintas dokumen */}
          {(spec.references ?? []).length > 0 && (
            <div className="space-y-3">
              {(spec.references ?? []).map((refSpec) => {
                const selectedId = String(values[refSpec.idField] ?? "");
                const manualVal = String(values[refSpec.manualField] ?? "");
                const isCopy = copyEnabled[refSpec.idField] ?? true;

                return (
                  <ReferenceField
                    key={refSpec.idField}
                    id={`ref-${refSpec.idField}`}
                    label={refSpec.label}
                    sourceType={refSpec.sourceType}
                    selectedId={selectedId}
                    manualValue={manualVal}
                    copyEnabled={isCopy}
                    infoText={refInfoText[refSpec.idField]}
                    disabled={isReadOnly}
                    onSelectId={(nextId) => {
                      setValues((prev) => ({ ...prev, [refSpec.idField]: nextId }));
                      if (!nextId || nextId === MANUAL_REF_VALUE) {
                        unlockAll();
                        setExpectedReceiptAmount(null);
                        setRefInfoText((prev) => ({ ...prev, [refSpec.idField]: "" }));
                      } else if (isCopy) {
                        void triggerAutofill(refSpec, nextId);
                      }
                    }}
                    onManualChange={(nextManual) =>
                      setValues((prev) => ({ ...prev, [refSpec.manualField]: nextManual }))
                    }
                    onToggleCopy={(checked) => {
                      setCopyEnabled((prev) => ({ ...prev, [refSpec.idField]: checked }));
                      if (!checked) {
                        unlockAll();
                      } else if (selectedId && selectedId !== MANUAL_REF_VALUE) {
                        void triggerAutofill(refSpec, selectedId);
                      }
                    }}
                  />
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {spec.fields.map((field) => {
              const colSpan = field.fullWidth ? "sm:col-span-2" : "";
              const err = fieldErrors[field.name];
              const locked =
                isReadOnly || Boolean(field.readOnly) || lockedScalarFields.has(field.name);

              if (field.kind === "deadline") {
                const computed = computeBusinessDeadline(
                  String(values.date ?? ""),
                  field.deadlineBusinessDays ?? 3
                );
                return (
                  <div key={field.name} className={colSpan}>
                    <TextField
                      id={`doc-${field.name}`}
                      label={field.label}
                      value={computed}
                      readOnly
                      hint="Dihitung otomatis melewati akhir pekan"
                    />
                  </div>
                );
              }

              if (field.kind === "textarea") {
                return (
                  <div key={field.name} className={colSpan}>
                    <TextareaField
                      id={`doc-${field.name}`}
                      label={field.label}
                      required={field.required}
                      placeholder={field.placeholder}
                      readOnly={locked}
                      value={String(values[field.name] ?? "")}
                      onChange={(e) => setField(field.name, e.target.value)}
                      error={err}
                    />
                  </div>
                );
              }

              if (field.kind === "supplier") {
                return (
                  <div key={field.name} className={colSpan}>
                    <SuggestField
                      id={`doc-${field.name}`}
                      label={field.label}
                      required={field.required}
                      placeholder={field.placeholder}
                      readOnly={locked}
                      suggestions={supplierNames}
                      value={String(values[field.name] ?? "")}
                      onChange={(e) => setField(field.name, e.target.value)}
                      error={err}
                    />
                  </div>
                );
              }

              if (field.kind === "number") {
                return (
                  <div key={field.name} className={colSpan}>
                    <TextField
                      id={`doc-${field.name}`}
                      type="number"
                      min={1}
                      max={999_999_999}
                      label={field.label}
                      required={field.required}
                      readOnly={locked}
                      value={Number(values[field.name] ?? 0)}
                      onChange={(e) =>
                        setField(
                          field.name,
                          Math.max(0, Math.floor(Number(e.target.value) || 0))
                        )
                      }
                      error={err}
                    />
                    {type === "Kuitansi" && amountPreviewWords && (
                      <p className="mt-1.5 text-xs italic text-primary-700 bg-primary-light/60 px-3 py-1.5 rounded-lg">
                        Terbilang: {amountPreviewWords}
                      </p>
                    )}
                  </div>
                );
              }

              return (
                <div key={field.name} className={colSpan}>
                  <TextField
                    id={`doc-${field.name}`}
                    type={field.kind === "date" ? "date" : "text"}
                    label={field.label}
                    required={field.required}
                    placeholder={field.placeholder}
                    readOnly={locked}
                    value={String(values[field.name] ?? "")}
                    onChange={(e) => setField(field.name, e.target.value)}
                    error={err}
                  />
                </div>
              );
            })}
          </div>

          {spec.itemEditor && (
            <div className="pt-2 border-t border-neutral-100">
              <ItemEditor
                variant={spec.itemEditor}
                items={items}
                onChange={setItems}
                fieldErrors={fieldErrors}
                lockedFields={lockedItemFields}
                readOnlyAll={isReadOnly}
              />
            </div>
          )}
        </CardBody>

        <CardFooter className="flex items-center justify-between gap-3">
          <Button
            variant="secondary"
            onClick={() => router.push(`/app/dokumen/${type}`)}
            disabled={submitting}
          >
            Batal
          </Button>
          <Button
            type="submit"
            loading={submitting}
            loadingLabel="Menyimpan..."
            disabled={isReadOnly}
          >
            {mode === "create" ? `Simpan ${meta.shortLabel}` : "Simpan Perubahan"}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
