"use client";

import React, { useState } from "react";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { useToast } from "@/components/ui/toast-host";
import type {
  BankAccountRecord,
  PlatformSettings,
} from "@/lib/db/repositories/platform";
import {
  addBankAccountAction,
  savePlatformConfigAction,
  toggleBankAccountAction,
  uploadPlatformAssetAction,
} from "./actions";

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
              Logo Platform (`platform/logo.png`)
            </h2>
          </CardHeader>
          <CardBody className="space-y-3">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt="Logo Platform"
                className="w-20 h-20 rounded-xl object-contain border border-neutral-200 p-1"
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
              className="block w-full text-xs text-neutral-600"
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-neutral-900">
              Gambar QRIS (`platform/qris.png`)
            </h2>
          </CardHeader>
          <CardBody className="space-y-3">
            {qrisUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrisUrl}
                alt="QRIS BOSAPP"
                className="w-32 h-32 rounded-xl object-contain border border-neutral-200 p-1"
              />
            ) : (
              <p className="text-xs text-neutral-500">Belum ada gambar QRIS diunggah.</p>
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploading === "qris"}
              onChange={(e) => void handleUploadAsset("qris", e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-neutral-600"
            />
          </CardBody>
        </Card>
      </div>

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
