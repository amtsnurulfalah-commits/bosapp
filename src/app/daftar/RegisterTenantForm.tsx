"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { TextField, TextareaField, FieldError } from "@/components/ui/Field";
import { useToast } from "@/components/ui/toast-host";
import { deriveSchoolCode } from "@/lib/tenant/helpers";
import { COMMON_TIMEZONES, registerTenantSchema, zodToFieldErrors } from "@/lib/zod/tenant";
import { registerTenantAction } from "./actions";
import {
  clearDaftarSessionStorage,
  DAFTAR_DRAFT_STORAGE_KEY,
  LegalConsentCheckbox,
  readStoredLegalConsent,
  writeStoredLegalConsent,
} from "./LegalConsentCheckbox";

interface DaftarDraft {
  institutionType?: "school" | "madrasah";
  name?: string;
  shortName?: string;
  npsn?: string;
  nsm?: string;
  headName?: string;
  treasurerName?: string;
  address?: string;
  timezone?: string;
}

export function RegisterTenantForm({ userEmail }: { userEmail: string }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [institutionType, setInstitutionType] = useState<"school" | "madrasah">("school");
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [npsn, setNpsn] = useState("");
  const [nsm, setNsm] = useState("");
  const [headName, setHeadName] = useState("");
  const [treasurerName, setTreasurerName] = useState("");
  const [address, setAddress] = useState("");
  const [timezone, setTimezone] = useState("Asia/Jakarta");
  const [legalAccepted, setLegalAccepted] = useState(false);

  const [draftLoaded, setDraftLoaded] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const legalCheckboxRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (readStoredLegalConsent()) {
      setLegalAccepted(true);
    }
    try {
      const raw = window.sessionStorage.getItem(DAFTAR_DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DaftarDraft;
        if (parsed.institutionType === "school" || parsed.institutionType === "madrasah") {
          setInstitutionType(parsed.institutionType);
        }
        if (typeof parsed.name === "string") setName(parsed.name);
        if (typeof parsed.shortName === "string") setShortName(parsed.shortName);
        if (typeof parsed.npsn === "string") setNpsn(parsed.npsn.replace(/\D/g, "").slice(0, 8));
        if (typeof parsed.nsm === "string") setNsm(parsed.nsm);
        if (typeof parsed.headName === "string") setHeadName(parsed.headName);
        if (typeof parsed.treasurerName === "string") setTreasurerName(parsed.treasurerName);
        if (typeof parsed.address === "string") setAddress(parsed.address);
        if (typeof parsed.timezone === "string" && parsed.timezone.trim()) {
          setTimezone(parsed.timezone);
        }
      }
    } catch {
      // Abaikan bila draft rusak atau storage tidak tersedia
    } finally {
      setDraftLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!draftLoaded) return;
    try {
      const draft: DaftarDraft = {
        institutionType,
        name,
        shortName,
        npsn,
        nsm,
        headName,
        treasurerName,
        address,
        timezone,
      };
      window.sessionStorage.setItem(DAFTAR_DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Abaikan bila storage tidak tersedia
    }
  }, [
    draftLoaded,
    institutionType,
    name,
    shortName,
    npsn,
    nsm,
    headName,
    treasurerName,
    address,
    timezone,
  ]);

  const codePreview = useMemo(() => deriveSchoolCode(shortName), [shortName]);

  const handleLegalToggle = (next: boolean) => {
    setLegalAccepted(next);
    writeStoredLegalConsent(next);
    if (next && fieldErrors.legalAccepted) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy.legalAccepted;
        return copy;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      institutionType,
      name,
      shortName,
      npsn,
      nsm,
      headName,
      treasurerName,
      address,
      timezone,
      legalAccepted,
    };

    const clientCheck = registerTenantSchema.safeParse(payload);
    if (!clientCheck.success) {
      const errors = zodToFieldErrors(clientCheck.error);
      setFieldErrors(errors);
      if (errors.legalAccepted && Object.keys(errors).length === 1) {
        showToast(errors.legalAccepted, "error");
        legalCheckboxRef.current?.focus();
      } else {
        showToast("Mohon lengkapi isian yang ditandai merah.", "error");
        if (errors.legalAccepted) {
          legalCheckboxRef.current?.focus();
        }
      }
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await registerTenantAction(clientCheck.data);
      if (!res.ok) {
        if (res.error.fieldErrors) {
          setFieldErrors(res.error.fieldErrors);
        }
        showToast(res.error.message, "error");
        return;
      }

      clearDaftarSessionStorage();
      showToast(
        "Pendaftaran berhasil! Masa coba gratis 7 hari telah aktif.",
        "success"
      );
      router.replace("/app/dashboard");
      router.refresh();
    } catch {
      showToast("Terjadi gangguan jaringan. Silakan coba lagi.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="p-3.5 rounded-xl bg-primary-light/70 border border-primary/15 text-xs text-primary-800">
        Akun pendaftar <strong>{userEmail}</strong> akan otomatis menjadi{" "}
        <strong>Admin Sekolah</strong> dengan masa coba gratis 7 hari (maksimal 3
        kali cetak dokumen tunggal).
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1.5">
          Tipe Satuan Pendidikan <span className="text-error">*</span>
        </label>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              { value: "school", label: "Sekolah (SD/SMP/SMA/SMK)" },
              { value: "madrasah", label: "Madrasah (MI/MTs/MA)" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setInstitutionType(opt.value)}
              className={`px-4 py-2.5 rounded-xl border text-sm font-medium text-left transition-all ${
                institutionType === opt.value
                  ? "border-primary bg-primary-light text-primary-700 ring-2 ring-primary/15"
                  : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <FieldError id="institutionType-error" message={fieldErrors.institutionType} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TextField
          id="name"
          label="Nama Satuan Pendidikan"
          placeholder="Contoh: MTs Nurul Falah"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fieldErrors.name}
        />
        <div>
          <TextField
            id="shortName"
            label="Nama Singkat"
            placeholder="Contoh: MTs Nurul Falah"
            required
            value={shortName}
            onChange={(e) => setShortName(e.target.value)}
            error={fieldErrors.shortName}
            hint={`Pratinjau kode {schoolId}: ${codePreview}`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TextField
          id="npsn"
          label="NPSN (8 digit)"
          placeholder="12345678"
          inputMode="numeric"
          maxLength={8}
          required
          value={npsn}
          onChange={(e) => setNpsn(e.target.value.replace(/\D/g, "").slice(0, 8))}
          error={fieldErrors.npsn}
        />
        {institutionType === "madrasah" && (
          <TextField
            id="nsm"
            label="NSM (Khusus Madrasah)"
            placeholder="121232010001"
            required
            value={nsm}
            onChange={(e) => setNsm(e.target.value)}
            error={fieldErrors.nsm}
          />
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TextField
          id="headName"
          label={
            institutionType === "madrasah" ? "Nama Kepala Madrasah" : "Nama Kepala Sekolah"
          }
          placeholder="Opsional, bisa dilengkapi di Pengaturan"
          value={headName}
          onChange={(e) => setHeadName(e.target.value)}
          error={fieldErrors.headName}
        />
        <TextField
          id="treasurerName"
          label="Nama Bendahara BOS"
          placeholder="Opsional, bisa dilengkapi di Pengaturan"
          value={treasurerName}
          onChange={(e) => setTreasurerName(e.target.value)}
          error={fieldErrors.treasurerName}
        />
      </div>

      <TextareaField
        id="address"
        label="Alamat Satuan Pendidikan"
        placeholder="Jl. Pendidikan No. 1, Kecamatan, Kabupaten/Kota"
        rows={2}
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        error={fieldErrors.address}
      />

      <div>
        <label htmlFor="timezone" className="block text-sm font-medium text-neutral-700 mb-1.5">
          Zona Waktu <span className="text-error">*</span>
        </label>
        <select
          id="timezone"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        >
          {COMMON_TIMEZONES.map((tz) => (
            <option key={tz.value} value={tz.value}>
              {tz.label}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-neutral-500">
          Menentukan tahun penomoran, bulan Romawi, dan format tanggal dokumen.
        </p>
        <FieldError id="timezone-error" message={fieldErrors.timezone} />
      </div>

      <LegalConsentCheckbox
        id="daftar-form-legal-consent"
        checked={legalAccepted}
        onChange={handleLegalToggle}
        error={fieldErrors.legalAccepted}
        inputRef={legalCheckboxRef}
        disabled={submitting}
      />

      <div className="pt-2 flex items-center justify-end gap-3">
        <Button type="submit" loading={submitting} loadingLabel="Mendaftarkan...">
          Daftar &amp; Mulai Coba Gratis 7 Hari
        </Button>
      </div>
    </form>
  );
}
