"use client";

import React, { useMemo, useState } from "react";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FieldError, TextField, TextareaField } from "@/components/ui/Field";
import { IconBuilding } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/toast-host";
import type { TenantSchoolRecord } from "@/lib/db/repositories/tenant";
import { deriveSchoolCode } from "@/lib/tenant/helpers";
import {
  COMMON_TIMEZONES,
  updateTenantProfileSchema,
  zodToFieldErrors,
} from "@/lib/zod/tenant";
import { saveProfileAction } from "@/app/app/pengaturan/actions";

export function ProfileSection({
  school,
  onSchoolCodeChange,
}: {
  school: TenantSchoolRecord;
  onSchoolCodeChange?: (code: string) => void;
}) {
  const { showToast } = useToast();

  const [institutionType, setInstitutionType] = useState<"school" | "madrasah">(
    school.institutionType
  );
  const [name, setName] = useState(school.name);
  const [shortName, setShortName] = useState(school.shortName);
  const [npsn, setNpsn] = useState(school.npsn);
  const [nsm, setNsm] = useState(school.nsm ?? "");
  const [headName, setHeadName] = useState(school.headName);
  const [treasurerName, setTreasurerName] = useState(school.treasurerName);
  const [address, setAddress] = useState(school.address);
  const [timezone, setTimezone] = useState(school.timezone || "Asia/Jakarta");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const codePreview = useMemo(() => deriveSchoolCode(shortName), [shortName]);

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
    };

    const parsed = updateTenantProfileSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(zodToFieldErrors(parsed.error));
      showToast("Mohon perbaiki isian profil yang ditandai merah.", "error");
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const res = await saveProfileAction(parsed.data);
      if (!res.ok) {
        if (res.error.fieldErrors) setFieldErrors(res.error.fieldErrors);
        showToast(res.error.message, "error");
        return;
      }
      onSchoolCodeChange?.(res.data.schoolCode);
      showToast("Profil satuan pendidikan berhasil disimpan.", "success");
    } catch {
      showToast("Gagal menyimpan profil. Silakan coba lagi.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Card>
        <CardHeader className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-primary text-white flex items-center justify-center shrink-0">
            <IconBuilding className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-neutral-900">
              1. Profil Satuan Pendidikan
            </h2>
            <p className="text-xs text-neutral-500">
              Identitas resmi untuk penandatanganan dokumen, KOP fallback, dan kode penomoran.
            </p>
          </div>
        </CardHeader>

        <CardBody className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Tipe Satuan Pendidikan <span className="text-error">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { value: "school", label: "Sekolah" },
                  { value: "madrasah", label: "Madrasah" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setInstitutionType(opt.value)}
                  className={`px-4 py-2 rounded-xl border text-sm font-medium transition-all ${
                    institutionType === opt.value
                      ? "border-primary bg-primary-light text-primary-700"
                      : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextField
              id="prof-name"
              label="Nama Satuan Pendidikan"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={fieldErrors.name}
            />
            <TextField
              id="prof-shortName"
              label="Nama Singkat"
              required
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              error={fieldErrors.shortName}
              hint={`Pratinjau kode {schoolId}: ${codePreview}`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextField
              id="prof-npsn"
              label="NPSN (8 digit)"
              required
              inputMode="numeric"
              maxLength={8}
              value={npsn}
              onChange={(e) => setNpsn(e.target.value.replace(/\D/g, "").slice(0, 8))}
              error={fieldErrors.npsn}
            />
            {institutionType === "madrasah" && (
              <TextField
                id="prof-nsm"
                label="NSM (Wajib untuk Madrasah, maks. 12 digit)"
                required
                inputMode="numeric"
                maxLength={12}
                value={nsm}
                onChange={(e) => setNsm(e.target.value.replace(/\D/g, "").slice(0, 12))}
                error={fieldErrors.nsm}
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextField
              id="prof-headName"
              label={
                institutionType === "madrasah"
                  ? "Nama Kepala Madrasah"
                  : "Nama Kepala Sekolah"
              }
              required
              value={headName}
              onChange={(e) => setHeadName(e.target.value)}
              error={fieldErrors.headName}
            />
            <TextField
              id="prof-treasurerName"
              label="Nama Bendahara BOS"
              required
              value={treasurerName}
              onChange={(e) => setTreasurerName(e.target.value)}
              error={fieldErrors.treasurerName}
            />
          </div>

          <TextareaField
            id="prof-address"
            label="Alamat Lengkap"
            required
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            error={fieldErrors.address}
          />

          <div>
            <label htmlFor="prof-tz" className="block text-sm font-medium text-neutral-700 mb-1.5">
              Zona Waktu <span className="text-error">*</span>
            </label>
            <select
              id="prof-tz"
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
            <FieldError id="prof-tz-error" message={fieldErrors.timezone} />
          </div>
        </CardBody>

        <CardFooter className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-xs text-neutral-500">
            Perubahan profil berlaku untuk seluruh dokumen dan pratinjau cetak.
          </p>
          <Button type="submit" loading={saving} loadingLabel="Menyimpan...">
            Simpan Profil
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
