"use client";

import React, { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FieldError, TextareaField } from "@/components/ui/Field";
import { useToast } from "@/components/ui/toast-host";
import type { DocumentType } from "@/lib/documents/types";
import { sendDocumentEmailSchema } from "@/lib/documents/send-schema";
import { sendDocumentEmailAction } from "@/app/app/dokumen/[type]/actions";

export interface SendEmailDialogProps {
  type: DocumentType;
  documentId: string;
  defaultRecipient: string;
  showPackageOption: boolean;
  canSendSingle: boolean;
  canSendPackage: boolean;
  isTrial: boolean;
  isReadOnly: boolean;
}

export function SendEmailDialog({
  type,
  documentId,
  defaultRecipient,
  showPackageOption,
  canSendSingle,
  canSendPackage,
  isTrial,
  isReadOnly,
}: SendEmailDialogProps) {
  const titleId = useId();
  const { showToast } = useToast();

  const [openKind, setOpenKind] = useState<"single" | "package" | null>(null);
  const [recipient1, setRecipient1] = useState(defaultRecipient);
  const [recipient2, setRecipient2] = useState("");
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | undefined>(undefined);
  const [sending, setSending] = useState(false);

  // Fitur kirim tersembunyi/dinonaktifkan saat trial [seksi 12.2]
  if (isTrial) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!openKind) return;

    const recipients = [recipient1.trim(), recipient2.trim()].filter(Boolean);
    const parsed = sendDocumentEmailSchema.safeParse({
      documentId,
      kind: openKind,
      recipients,
      note,
    });

    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || "Periksa alamat email penerima.";
      setErrorMsg(msg);
      showToast(msg, "error");
      return;
    }

    setErrorMsg(undefined);
    setSending(true);
    try {
      const res = await sendDocumentEmailAction(type, parsed.data);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast(
        `${openKind === "package" ? "Paket dokumen" : "Dokumen"} berhasil dikirim ke ${res.data.recipients.join(", ")}.`,
        "success"
      );
      setOpenKind(null);
      setRecipient2("");
      setNote("");
    } catch {
      showToast("Terjadi gangguan jaringan saat mengirim email.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="no-print flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="md"
          disabled={isReadOnly || !canSendSingle}
          onClick={() => setOpenKind("single")}
          title={
            canSendSingle
              ? "Kirim PDF dokumen ini ke email (maks 2 penerima)"
              : "Fitur kirim email tidak aktif pada paket saat ini"
          }
        >
          Kirim ke Email
        </Button>

        {showPackageOption && (
          <Button
            variant="secondary"
            size="md"
            disabled={isReadOnly || !canSendPackage}
            onClick={() => setOpenKind("package")}
            title={
              canSendPackage
                ? "Kirim PDF paket seluruh rantai ke email (maks 2 penerima)"
                : "Kirim Paket tidak aktif pada paket saat ini"
            }
          >
            Kirim Paket Email
          </Button>
        )}
      </div>

      <Modal open={Boolean(openKind)} onClose={() => setOpenKind(null)} titleId={titleId}>
        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-neutral-900">
              {openKind === "package"
                ? "Kirim Paket Dokumen ke Email"
                : "Kirim Dokumen ke Email"}
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              Lampiran PDF identik dengan hasil cetak. Maksimal 2 penerima per pengiriman.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="send-r1"
                className="block text-xs font-medium text-neutral-700 mb-1"
              >
                Penerima 1 <span className="text-error">*</span>
              </label>
              <input
                id="send-r1"
                type="email"
                required
                value={recipient1}
                onChange={(e) => setRecipient1(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-300 bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="send-r2"
                className="block text-xs font-medium text-neutral-700 mb-1"
              >
                Penerima 2 (opsional)
              </label>
              <input
                id="send-r2"
                type="email"
                placeholder="email.kedua@contoh.id"
                value={recipient2}
                onChange={(e) => setRecipient2(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-300 bg-white"
              />
            </div>

            <FieldError id="send-email-err" message={errorMsg} />

            <TextareaField
              id="send-note"
              label="Pesan Pengantar (opsional)"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              onClick={() => setOpenKind(null)}
              disabled={sending}
            >
              Batal
            </Button>
            <Button type="submit" loading={sending} loadingLabel="Mengirim PDF...">
              Kirim Sekarang
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
