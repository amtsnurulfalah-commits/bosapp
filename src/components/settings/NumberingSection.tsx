"use client";

import React, { useState } from "react";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { IconSliders } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/toast-host";
import { DOCUMENT_TYPE_META, TYPE_ORDER, type DocumentType } from "@/lib/documents/types";
import { previewDocumentNumber } from "@/lib/tenant/helpers";
import {
  ALLOWED_NUMBER_PLACEHOLDERS,
  isValidNumberTemplate,
} from "@/lib/zod/tenant";
import { saveNumberingAction } from "@/app/app/pengaturan/actions";

export interface NumberingSectionProps {
  initialTemplates: Record<DocumentType, string>;
  schoolCode: string;
  timezone: string;
}

export function NumberingSection({
  initialTemplates,
  schoolCode,
  timezone,
}: NumberingSectionProps) {
  const { showToast } = useToast();
  const [templates, setTemplates] = useState<Record<DocumentType, string>>(initialTemplates);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    for (const docType of TYPE_ORDER) {
      if (!isValidNumberTemplate(templates[docType])) {
        showToast(
          `Template untuk ${DOCUMENT_TYPE_META[docType].label} tidak valid.`,
          "error"
        );
        return;
      }
    }

    setSaving(true);
    try {
      const res = await saveNumberingAction({
        templates: TYPE_ORDER.map((docType) => ({
          docType,
          template: templates[docType].trim(),
        })),
      });
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast("Template penomoran dokumen berhasil disimpan.", "success");
    } catch {
      showToast("Gagal menyimpan template penomoran.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave}>
      <Card>
        <CardHeader className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white flex items-center justify-center shrink-0">
            <IconSliders className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-neutral-900">
              3. Penomoran Dokumen
            </h2>
            <p className="text-xs text-neutral-500">
              Placeholder sah:{" "}
              {ALLOWED_NUMBER_PLACEHOLDERS.map((p) => (
                <code key={p} className="mx-0.5 px-1 py-0.5 rounded bg-neutral-100 text-neutral-700">
                  {p}
                </code>
              ))}
            </p>
          </div>
        </CardHeader>

        <CardBody className="space-y-3">
          {TYPE_ORDER.map((docType) => {
            const meta = DOCUMENT_TYPE_META[docType];
            const tpl = templates[docType] ?? "";
            const valid = isValidNumberTemplate(tpl);
            const preview = valid
              ? previewDocumentNumber(tpl, docType, schoolCode, new Date(), timezone, 1)
              : "Format tidak valid";

            return (
              <div
                key={docType}
                className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center p-3 rounded-xl border border-neutral-200/90 bg-neutral-50/40"
              >
                <div className="lg:col-span-4">
                  <p className="text-xs font-semibold text-neutral-800">{meta.label}</p>
                  <p className="text-[11px] text-neutral-500">
                    Kode: <span className="font-mono">{meta.code}</span>{" "}
                    {meta.isVendorDoc ? "(Surat Vendor)" : "(Surat Sekolah)"}
                  </p>
                </div>
                <div className="lg:col-span-5">
                  <input
                    type="text"
                    value={tpl}
                    maxLength={120}
                    onChange={(e) =>
                      setTemplates((prev) => ({ ...prev, [docType]: e.target.value }))
                    }
                    className={`w-full px-3 py-2 text-xs font-mono rounded-lg border bg-white focus:outline-none focus:ring-2 ${
                      valid
                        ? "border-neutral-300 focus:ring-primary/20 focus:border-primary"
                        : "border-error focus:ring-error/20 focus:border-error"
                    }`}
                  />
                </div>
                <div className="lg:col-span-3">
                  <p
                    className={`text-xs font-mono truncate px-2.5 py-1.5 rounded-lg ${
                      valid
                        ? "bg-primary-light/70 text-primary-800"
                        : "bg-error-light text-error-700"
                    }`}
                    title={preview}
                  >
                    {preview}
                  </p>
                </div>
              </div>
            );
          })}
        </CardBody>

        <CardFooter className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-xs text-neutral-500">
            Perubahan template hanya berlaku untuk dokumen baru dan tidak mengubah nomor yang sudah terbit.
          </p>
          <Button type="submit" loading={saving} loadingLabel="Menyimpan...">
            Simpan Penomoran
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
