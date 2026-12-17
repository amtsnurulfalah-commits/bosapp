"use client";

import React, { useState } from "react";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { LightboxImage } from "@/components/ui/LightboxImage";
import { IconDocument } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/toast-host";
import type { KopLine, TenantSchoolRecord } from "@/lib/db/repositories/tenant";
import { normalizeKopLines } from "@/lib/tenant/helpers";
import {
  deleteLogoAction,
  saveKopAction,
  uploadLogoAction,
} from "@/app/app/pengaturan/actions";

export interface KopSectionProps {
  school: TenantSchoolRecord;
  initialLogoLeftUrl: string | null;
  initialLogoRightUrl: string | null;
}

export function KopSection({
  school,
  initialLogoLeftUrl,
  initialLogoRightUrl,
}: KopSectionProps) {
  const { showToast } = useToast();

  const [logoCount, setLogoCount] = useState<1 | 2>(school.logoCount);
  const [kopLines, setKopLines] = useState<KopLine[]>(() =>
    normalizeKopLines(school.kopLines)
  );
  const [logoLeftUrl, setLogoLeftUrl] = useState<string | null>(initialLogoLeftUrl);
  const [logoRightUrl, setLogoRightUrl] = useState<string | null>(initialLogoRightUrl);

  const [uploadingSide, setUploadingSide] = useState<"left" | "right" | null>(null);
  const [saving, setSaving] = useState(false);

  const hasCustomKop = kopLines.some((l) => l.text.trim().length > 0);

  const updateLine = (idx: number, patch: Partial<KopLine>) => {
    setKopLines((prev) =>
      prev.map((line, i) => (i === idx ? { ...line, ...patch } : line))
    );
  };

  const handleUpload = async (side: "left" | "right", file: File | null) => {
    if (!file) return;
    setUploadingSide(side);
    try {
      const fd = new FormData();
      fd.append("side", side);
      fd.append("file", file);
      const res = await uploadLogoAction(fd);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      if (side === "left") setLogoLeftUrl(res.data.url);
      else setLogoRightUrl(res.data.url);
      showToast(
        `Logo ${side === "left" ? "kiri" : "kanan"} berhasil diunggah.`,
        "success"
      );
    } catch {
      showToast("Gagal mengunggah logo.", "error");
    } finally {
      setUploadingSide(null);
    }
  };

  const handleDeleteLogo = async (side: "left" | "right") => {
    setUploadingSide(side);
    try {
      const res = await deleteLogoAction(side);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      if (side === "left") setLogoLeftUrl(null);
      else setLogoRightUrl(null);
      showToast(`Logo ${side === "left" ? "kiri" : "kanan"} dihapus.`, "info");
    } finally {
      setUploadingSide(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveKopAction({ logoCount, kopLines });
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast("Pengaturan KOP surat berhasil disimpan.", "success");
    } catch {
      showToast("Gagal menyimpan KOP surat.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave}>
      <Card>
        <CardHeader className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0">
            <IconDocument className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-neutral-900">
              2. KOP Surat &amp; Logo
            </h2>
            <p className="text-xs text-neutral-500">
              Pratinjau langsung bergaya cetak dengan 1–2 logo (PNG/JPEG/WebP maks 5 MB) dan 5 baris teks KOP.
            </p>
          </div>
        </CardHeader>

        <CardBody className="space-y-6">
          {/* Pratinjau KOP langsung */}
          <div className="bg-white border-2 border-neutral-200 rounded-xl p-5 shadow-inner">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-3">
              Pratinjau KOP Surat
            </p>
            <div className="flex items-center justify-between gap-4 pb-3 border-b-[3px] border-double border-neutral-900">
              <div className="w-16 h-16 shrink-0 flex items-center justify-center">
                {logoLeftUrl ? (
                  <LightboxImage
                    src={logoLeftUrl}
                    alt="Logo Kiri"
                    caption="Logo Kiri KOP Sekolah"
                    wrapperClassName="w-16 h-16 rounded-lg"
                    imgClassName="max-w-full max-h-full object-contain"
                    fallbackText="Logo Kiri"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-lg border border-dashed border-neutral-300 text-[10px] text-neutral-400 flex items-center justify-center text-center">
                    Logo Kiri
                  </div>
                )}
              </div>

              <div className="flex-1 text-center leading-tight space-y-0.5">
                {hasCustomKop ? (
                  kopLines.map((line, i) =>
                    line.text.trim() ? (
                      <p
                        key={i}
                        style={{ fontSize: `${line.fontSize}px` }}
                        className={`${line.bold ? "font-bold" : "font-normal"} ${
                          line.italic ? "italic" : ""
                        } text-neutral-900`}
                      >
                        {line.text}
                      </p>
                    ) : null
                  )
                ) : (
                  <>
                    <p className="text-base font-bold text-neutral-900 uppercase">
                      {school.name}
                    </p>
                    <p className="text-xs text-neutral-700">{school.address || "Alamat satuan pendidikan"}</p>
                    <p className="text-xs text-neutral-600">
                      NPSN: {school.npsn}
                      {school.institutionType === "madrasah" && school.nsm
                        ? ` | NSM: ${school.nsm}`
                        : ""}
                    </p>
                  </>
                )}
              </div>

              {logoCount === 2 ? (
                <div className="w-16 h-16 shrink-0 flex items-center justify-center">
                  {logoRightUrl ? (
                    <LightboxImage
                      src={logoRightUrl}
                      alt="Logo Kanan"
                      caption="Logo Kanan KOP Sekolah"
                      wrapperClassName="w-16 h-16 rounded-lg"
                      imgClassName="max-w-full max-h-full object-contain"
                      fallbackText="Logo Kanan"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-lg border border-dashed border-neutral-300 text-[10px] text-neutral-400 flex items-center justify-center text-center">
                      Logo Kanan
                    </div>
                  )}
                </div>
              ) : (
                <div className="w-16 shrink-0" aria-hidden="true" />
              )}
            </div>
          </div>

          {/* Jumlah logo & unggah */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-neutral-700">Jumlah Logo:</span>
              {([1, 2] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setLogoCount(cnt)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    logoCount === cnt
                      ? "border-primary bg-primary-light text-primary-700"
                      : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
                  }`}
                >
                  {cnt} Logo
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(["left", "right"] as const).map((side) => {
                if (side === "right" && logoCount === 1) return null;
                const url = side === "left" ? logoLeftUrl : logoRightUrl;
                const busy = uploadingSide === side;
                return (
                  <div
                    key={side}
                    className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50/70 space-y-2.5"
                  >
                    <p className="text-xs font-semibold text-neutral-700">
                      Logo {side === "left" ? "Kiri" : "Kanan"}
                    </p>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={busy}
                      onChange={(e) => handleUpload(side, e.target.files?.[0] ?? null)}
                      className="block w-full text-xs text-neutral-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary-light file:text-primary-700 hover:file:bg-primary-100"
                    />
                    {url && (
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={busy}
                        onClick={() => handleDeleteLogo(side)}
                        className="!text-error hover:!bg-error-light/60"
                      >
                        Hapus Logo
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5 Baris teks KOP */}
          <div className="space-y-3">
            <p className="text-sm font-medium text-neutral-700">
              5 Baris Teks KOP{" "}
              <span className="text-xs font-normal text-neutral-500">
                (kosongkan semua untuk memakai KOP otomatis dari profil)
              </span>
            </p>
            {kopLines.map((line, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center p-3 rounded-xl border border-neutral-200 bg-neutral-50/50"
              >
                <div className="sm:col-span-7">
                  <input
                    type="text"
                    value={line.text}
                    maxLength={200}
                    placeholder={`Baris KOP ${idx + 1}`}
                    onChange={(e) => updateLine(idx, { text: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div className="sm:col-span-2 flex items-center gap-1.5">
                  <input
                    type="number"
                    min={8}
                    max={36}
                    value={line.fontSize}
                    onChange={(e) =>
                      updateLine(idx, {
                        fontSize: Math.min(36, Math.max(8, Number(e.target.value) || 10)),
                      })
                    }
                    aria-label={`Ukuran font baris ${idx + 1}`}
                    className="w-full px-2.5 py-2 text-sm rounded-lg border border-neutral-300 bg-white text-center tabular-nums"
                  />
                  <span className="text-xs text-neutral-500">pt</span>
                </div>
                <div className="sm:col-span-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateLine(idx, { bold: !line.bold })}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                      line.bold
                        ? "border-primary bg-primary-light text-primary-700"
                        : "border-neutral-200 bg-white text-neutral-600"
                    }`}
                  >
                    Tebal
                  </button>
                  <button
                    type="button"
                    onClick={() => updateLine(idx, { italic: !line.italic })}
                    className={`flex-1 py-1.5 rounded-lg text-xs italic font-medium border transition-colors ${
                      line.italic
                        ? "border-primary bg-primary-light text-primary-700"
                        : "border-neutral-200 bg-white text-neutral-600"
                    }`}
                  >
                    Miring
                  </button>
                </div>
              </div>
            ))}
          </div>
        </CardBody>

        <CardFooter className="flex justify-end">
          <Button type="submit" loading={saving} loadingLabel="Menyimpan KOP...">
            Simpan KOP Surat
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
