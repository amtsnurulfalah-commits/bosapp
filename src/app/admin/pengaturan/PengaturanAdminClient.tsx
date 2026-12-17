"use client";

import React, { useState } from "react";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { LightboxImage } from "@/components/ui/LightboxImage";
import { useToast } from "@/components/ui/toast-host";
import type {
  BankAccountRecord,
  PlatformSettings,
  SocialLinkItem,
  SocialPlatformKey,
} from "@/lib/db/repositories/platform";
import {
  addBankAccountAction,
  savePlatformConfigAction,
  savePlatformContactAction,
  toggleBankAccountAction,
  uploadPlatformAssetAction,
} from "./actions";

const SOCIAL_PLATFORM_OPTIONS: { value: SocialPlatformKey; label: string }[] = [
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "youtube", label: "YouTube" },
  { value: "tiktok", label: "TikTok" },
  { value: "x", label: "X (Twitter)" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "telegram", label: "Telegram" },
  { value: "website", label: "Website" },
  { value: "other", label: "Lainnya" },
];

export interface PengaturanAdminClientProps {
  settings: PlatformSettings | null;
  logoUrl: string | null;
  qrisUrl: string | null;
  banks: BankAccountRecord[];
}

export function PengaturanAdminClient({
  settings,
  logoUrl: initialLogoUrl,
  qrisUrl: initialQrisUrl,
  banks,
}: PengaturanAdminClientProps) {
  const { showToast } = useToast();

  const [platformName, setPlatformName] = useState(settings?.platformName ?? "BOSAPP");
  const [feeFixedIdr, setFeeFixedIdr] = useState(settings?.feeFixedIdr ?? 2500);
  const [feePercent, setFeePercent] = useState(settings?.feePercent ?? 1.5);
  const [addonSingle, setAddonSingle] = useState(settings?.addonPriceSingleIdr ?? 1000);
  const [addonPackage, setAddonPackage] = useState(settings?.addonPricePackageIdr ?? 1500);
  const [savingConfig, setSavingConfig] = useState(false);

  const [logoUrl, setLogoUrl] = useState(initialLogoUrl);
  const [qrisUrl, setQrisUrl] = useState(initialQrisUrl);
  const [uploading, setUploading] = useState<"logo" | "qris" | null>(null);

  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [holderName, setHolderName] = useState("");
  const [savingBank, setSavingBank] = useState(false);

  const [supportEmail, setSupportEmail] = useState(settings?.supportEmail ?? "");
  const [supportWhatsapp, setSupportWhatsapp] = useState(settings?.supportWhatsapp ?? "");
  const [supportAddress, setSupportAddress] = useState(settings?.supportAddress ?? "");
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>(
    settings?.socialLinks ?? []
  );
  const [savingContact, setSavingContact] = useState(false);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const res = await savePlatformConfigAction({
        platformName,
        feeFixedIdr,
        feePercent,
        addonPriceSingleIdr: addonSingle,
        addonPricePackageIdr: addonPackage,
      });
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast("Pengaturan platform berhasil disimpan.", "success");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleUploadAsset = async (kind: "logo" | "qris", file: File | null) => {
    if (!file) return;
    setUploading(kind);
    try {
      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("file", file);
      const res = await uploadPlatformAssetAction(fd);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      if (kind === "logo") setLogoUrl(res.data.url);
      else setQrisUrl(res.data.url);
      showToast(
        kind === "logo" ? "Logo platform berhasil diperbarui." : "Gambar QRIS berhasil diperbarui.",
        "success"
      );
    } finally {
      setUploading(null);
    }
  };

  const handleAddBank = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBank(true);
    try {
      const res = await addBankAccountAction({
        bankName,
        accountNumber,
        holderName,
        displayOrder: banks.length,
      });
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast("Rekening bank baru ditambahkan.", "success");
      setBankName("");
      setAccountNumber("");
      setHolderName("");
    } finally {
      setSavingBank(false);
    }
  };

  const handleToggleBank = async (bank: BankAccountRecord) => {
    await toggleBankAccountAction(bank.id, !bank.isActive);
    showToast(
      `Rekening ${bank.bankName} ${!bank.isActive ? "diaktifkan" : "dinonaktifkan"}.`,
      "info"
    );
  };

  const handleAddSocialLink = () => {
    setSocialLinks((prev) => [
      ...prev,
      {
        id: `social-${Date.now()}-${prev.length + 1}`,
        platform: "instagram",
        label: "Instagram",
        url: "",
      },
    ]);
  };

  const handleUpdateSocialLink = (
    id: string,
    patch: Partial<SocialLinkItem>
  ) => {
    setSocialLinks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleRemoveSocialLink = (id: string) => {
    setSocialLinks((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingContact(true);
    try {
      const res = await savePlatformContactAction({
        supportEmail,
        supportWhatsapp,
        supportAddress,
        socialLinks,
      });
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      setSocialLinks(res.data.socialLinks);
      showToast("Kontak & media sosial platform berhasil disimpan.", "success");
    } finally {
      setSavingContact(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Identitas, Fee & Harga Add-on */}
      <form onSubmit={handleSaveConfig}>
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-neutral-900">
              Identitas Platform, Fee Global &amp; Harga Add-On
            </h2>
          </CardHeader>
          <CardBody className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <TextField
                id="plat-name"
                label="Nama Tampilan Platform"
                required
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
              />
            </div>
            <TextField
              id="plat-fee-fixed"
              type="number"
              min={0}
              label="Fee Tetap Global (Rp)"
              value={feeFixedIdr}
              onChange={(e) => setFeeFixedIdr(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
            />
            <TextField
              id="plat-fee-pct"
              type="number"
              min={0}
              max={100}
              step="0.01"
              label="Fee Persentase Global (%)"
              value={feePercent}
              onChange={(e) => setFeePercent(Math.max(0, Number(e.target.value) || 0))}
            />
            <TextField
              id="plat-addon-single"
              type="number"
              min={100}
              label="Harga Add-On Kirim Tunggal (Rp)"
              value={addonSingle}
              onChange={(e) => setAddonSingle(Math.max(100, Math.floor(Number(e.target.value) || 0)))}
            />
            <TextField
              id="plat-addon-pkg"
              type="number"
              min={100}
              label="Harga Add-On Kirim Paket (Rp)"
              value={addonPackage}
              onChange={(e) => setAddonPackage(Math.max(100, Math.floor(Number(e.target.value) || 0)))}
            />
          </CardBody>
          <CardFooter className="flex justify-end">
            <Button type="submit" loading={savingConfig}>
              Simpan Pengaturan
            </Button>
          </CardFooter>
        </Card>
      </form>

      {/* Logo Platform & Gambar QRIS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-neutral-900">
              Logo Platform
            </h2>
          </CardHeader>
          <CardBody className="space-y-3">
            {logoUrl ? (
              <LightboxImage
                src={logoUrl}
                alt="Logo Platform"
                caption={`Logo Platform — ${platformName}`}
                wrapperClassName="w-20 h-20 rounded-xl border border-neutral-200 p-1 bg-white"
                imgClassName="w-full h-full object-contain"
                fallbackText="Logo"
              />
            ) : (
              <div className="w-20 h-20 rounded-xl bg-gradient-primary text-white font-bold text-xl flex items-center justify-center">
                BA
              </div>
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploading === "logo"}
              onChange={(e) => void handleUploadAsset("logo", e.target.files?.[0] ?? null)}
              className="block w-full max-w-full text-xs text-neutral-600"
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-neutral-900">
              Gambar QRIS
            </h2>
          </CardHeader>
          <CardBody className="space-y-3">
            {qrisUrl ? (
              <LightboxImage
                src={qrisUrl}
                alt="QRIS BOSAPP"
                caption={`Gambar QRIS — ${platformName}`}
                wrapperClassName="w-32 h-32 rounded-xl border border-neutral-200 p-1 bg-white"
                imgClassName="w-full h-full object-contain"
                fallbackText="QRIS"
              />
            ) : (
              <p className="text-xs text-neutral-500">Belum ada gambar QRIS diunggah.</p>
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploading === "qris"}
              onChange={(e) => void handleUploadAsset("qris", e.target.files?.[0] ?? null)}
              className="block w-full max-w-full text-xs text-neutral-600"
            />
          </CardBody>
        </Card>
      </div>

      {/* Kontak & Media Sosial Platform (tampil pada halaman legal) */}
      <form onSubmit={handleSaveContact}>
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-neutral-900">
              Kontak Dukungan &amp; Media Sosial Platform
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Ditampilkan secara otomatis pada halaman Syarat &amp; Ketentuan, Kebijakan Privasi, dan Keamanan Data.
            </p>
          </CardHeader>
          <CardBody className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextField
                id="plat-support-email"
                type="email"
                label="Email Kontak / Dukungan"
                placeholder="support@bosapp.id"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
              />
              <TextField
                id="plat-support-wa"
                label="WhatsApp / Telepon Dukungan (Opsional)"
                placeholder="+62 812-0000-0000"
                value={supportWhatsapp}
                onChange={(e) => setSupportWhatsapp(e.target.value)}
              />
              <div className="sm:col-span-2">
                <TextField
                  id="plat-support-address"
                  label="Alamat / Domisili Hukum (Opsional)"
                  placeholder="Jakarta, Indonesia"
                  value={supportAddress}
                  onChange={(e) => setSupportAddress(e.target.value)}
                />
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-neutral-900">
                    Daftar Media Sosial ({socialLinks.length})
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Tambahkan atau kurangi tautan media sosial sesuai saluran resmi yang dimiliki.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleAddSocialLink}
                >
                  + Tambah Media Sosial
                </Button>
              </div>

              {socialLinks.length === 0 ? (
                <p className="text-xs text-neutral-500 bg-neutral-50 border border-dashed border-neutral-200 rounded-xl p-4 text-center">
                  Belum ada media sosial ditambahkan. Klik tombol &ldquo;+ Tambah Media Sosial&rdquo; untuk menambahkan.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {socialLinks.map((item, idx) => (
                    <div
                      key={item.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 rounded-xl bg-neutral-50/80 border border-neutral-200/80 items-center min-w-0"
                    >
                      <div className="sm:col-span-3 min-w-0">
                        <label className="sr-only" htmlFor={`social-plat-${idx}`}>
                          Platform
                        </label>
                        <select
                          id={`social-plat-${idx}`}
                          value={item.platform}
                          onChange={(e) => {
                            const val = e.target.value as SocialPlatformKey;
                            const preset = SOCIAL_PLATFORM_OPTIONS.find((o) => o.value === val);
                            handleUpdateSocialLink(item.id, {
                              platform: val,
                              label: preset && val !== "other" ? preset.label : item.label,
                            });
                          }}
                          className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                        >
                          {SOCIAL_PLATFORM_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <label className="sr-only" htmlFor={`social-label-${idx}`}>
                          Label Tampilan
                        </label>
                        <input
                          id={`social-label-${idx}`}
                          type="text"
                          placeholder="Label (mis. Instagram)"
                          value={item.label}
                          onChange={(e) =>
                            handleUpdateSocialLink(item.id, { label: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <label className="sr-only" htmlFor={`social-url-${idx}`}>
                          URL Media Sosial
                        </label>
                        <input
                          id={`social-url-${idx}`}
                          type="url"
                          placeholder="https://instagram.com/bosapp.id"
                          value={item.url}
                          onChange={(e) =>
                            handleUpdateSocialLink(item.id, { url: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleRemoveSocialLink(item.id)}
                          title="Hapus media sosial"
                          aria-label={`Hapus ${item.label || "media sosial"}`}
                          className="px-2.5 py-2 rounded-xl text-xs font-medium text-error hover:bg-error-light/70 transition-colors"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardBody>
          <CardFooter className="flex justify-end">
            <Button type="submit" loading={savingContact}>
              Simpan Kontak &amp; Media Sosial
            </Button>
          </CardFooter>
        </Card>
      </form>

      {/* Daftar Rekening Bank */}
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-neutral-900">
            Rekening Bank Pembayaran ({banks.length})
          </h2>
        </CardHeader>
        <CardBody className="space-y-4">
          <ul className="divide-y divide-neutral-100 text-sm">
            {banks.map((b) => (
              <li key={b.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-neutral-900">
                    {b.bankName} — <span className="font-mono">{b.accountNumber}</span>
                  </p>
                  <p className="text-xs text-neutral-500">a.n. {b.holderName}</p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleToggleBank(b)}
                >
                  {b.isActive ? "Aktif (Nonaktifkan)" : "Nonaktif (Aktifkan)"}
                </Button>
              </li>
            ))}
          </ul>

          <form
            onSubmit={handleAddBank}
            className="pt-4 border-t border-neutral-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm"
          >
            <input
              required
              placeholder="Nama Bank (mis. BSI / BRI)"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              className="px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            />
            <input
              required
              placeholder="Nomor Rekening"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              className="px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            />
            <input
              required
              placeholder="Nama Pemilik Rekening"
              value={holderName}
              onChange={(e) => setHolderName(e.target.value)}
              className="px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            />
            <div className="sm:col-span-3 flex justify-end">
              <Button type="submit" variant="secondary" loading={savingBank}>
                + Tambah Rekening Bank
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
