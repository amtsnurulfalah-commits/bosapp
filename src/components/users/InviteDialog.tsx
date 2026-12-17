"use client";

import React, { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FieldError, TextField } from "@/components/ui/Field";
import { useToast } from "@/components/ui/toast-host";
import { inviteUserSchema } from "@/lib/zod/users";
import { zodToFieldErrors } from "@/lib/zod/tenant";
import { inviteUserAction } from "@/app/app/pengguna/actions";

export interface InviteDialogProps {
  remainingSlots: number;
  accountLimit: number;
}

export function InviteDialog({ remainingSlots, accountLimit }: InviteDialogProps) {
  const titleId = useId();
  const { showToast } = useToast();

  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"school_staff" | "school_admin">("school_staff");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const canInvite = remainingSlots > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = inviteUserSchema.safeParse({ email, role });
    if (!parsed.success) {
      setFieldErrors(zodToFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await inviteUserAction(parsed.data);
      if (!res.ok) {
        if (res.error.fieldErrors) setFieldErrors(res.error.fieldErrors);
        showToast(res.error.message, "error");
        return;
      }

      if (res.data.emailSent) {
        showToast(
          `Undangan untuk ${res.data.email} dibuat dan email undangan telah dikirim.`,
          "success"
        );
      } else {
        showToast(
          "Undangan tersimpan, namun email gagal dikirim — pengguna tetap dapat langsung masuk dengan Google atau klik Kirim Ulang.",
          "error"
        );
      }
      setEmail("");
      setRole("school_staff");
      setOpen(false);
    } catch {
      showToast("Gagal membuat undangan.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        disabled={!canInvite}
        title={
          canInvite
            ? "Undang pengguna baru"
            : `Batas akun paket (${accountLimit} akun) sudah penuh`
        }
      >
        + Undang Pengguna
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} titleId={titleId}>
        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-neutral-900">
              Undang Pengguna Baru
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              Pengguna terundang otomatis bergabung saat masuk menggunakan akun Google
              dengan alamat email di bawah.
            </p>
          </div>

          <TextField
            id="invite-email"
            type="email"
            label="Alamat Email Google"
            placeholder="nama@gmail.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
          />

          <div>
            <label htmlFor="invite-role" className="block text-sm font-medium text-neutral-700 mb-1.5">
              Peran <span className="text-error">*</span>
            </label>
            <select
              id="invite-role"
              value={role}
              onChange={(e) =>
                setRole(e.target.value as "school_staff" | "school_admin")
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="school_staff">Staf Sekolah (Kelola &amp; Cetak Dokumen)</option>
              <option value="school_admin">Admin Sekolah (Akses Penuh Tenant)</option>
            </select>
            <FieldError id="invite-role-error" message={fieldErrors.role} />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              onClick={() => setOpen(false)}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button type="submit" loading={submitting} loadingLabel="Mengirim...">
              Kirim Undangan
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
