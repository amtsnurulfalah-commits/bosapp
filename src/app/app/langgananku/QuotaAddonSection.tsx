"use client";

import React, { useMemo, useState } from "react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/toast-host";
import { formatRupiah } from "@/lib/format/idr";
import { validateAddonOrder } from "@/lib/quota/rules";
import { calculateBilling, type FeeConfig } from "@/lib/billing/calc";
import type { BankAccountRecord } from "@/lib/db/repositories/platform";
import type { EffectiveTenantStatus } from "@/lib/tenant-state";
import { submitQuotaAddonAction } from "./actions";

export interface QuotaAddonSectionProps {
  tenantStatus: EffectiveTenantStatus;
  planRemainingSingle: number | null;
  planRemainingPackage: number | null;
  addonRemainingSingle: number;
  addonRemainingPackage: number;
  priceSingleIdr: number;
  pricePackageIdr: number;
  feeConfig: FeeConfig;
  banks: BankAccountRecord[];
  topupBalanceIdr: number;
  uniqueBalanceIdr: number;
}

export function QuotaAddonSection({
  tenantStatus,
  planRemainingSingle,
  planRemainingPackage,
  addonRemainingSingle,
  addonRemainingPackage,
  priceSingleIdr,
  pricePackageIdr,
  feeConfig,
  banks,
  topupBalanceIdr,
  uniqueBalanceIdr,
}: QuotaAddonSectionProps) {
  const { showToast } = useToast();

  const [singleQty, setSingleQty] = useState(5);
  const [packageQty, setPackageQty] = useState(0);
  const [useBalance, setUseBalance] = useState(false);
  const [method, setMethod] = useState<"transfer" | "qris">("transfer");
  const [bankId, setBankId] = useState(banks[0]?.id ?? "");
  const [submitting, setSubmitting] = useState(false);

  const validation = useMemo(
    () =>
      validateAddonOrder({
        singleQty,
        packageQty,
        priceSingleIdr,
        pricePackageIdr,
        tenantStatus,
        role: "school_admin",
      }),
    [singleQty, packageQty, priceSingleIdr, pricePackageIdr, tenantStatus]
  );

  const preview = useMemo(
    () =>
      calculateBilling({
        kind: "quota_addon",
        basePriceIdr: validation.subtotalIdr,
        availableTopupBalanceIdr: topupBalanceIdr,
        availableUniqueBalanceIdr: uniqueBalanceIdr,
        useBalance,
        paymentMethod: method,
        feeConfig,
        uniqueCodeIdr: 0,
      }),
    [validation.subtotalIdr, topupBalanceIdr, uniqueBalanceIdr, useBalance, method, feeConfig]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.valid) {
      showToast(validation.message || "Pengajuan kuota tidak valid.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitQuotaAddonAction({
        singleQty,
        packageQty,
        useBalance,
        paymentMethod: preview.isFullyCoveredByBalance ? null : method,
        bankAccountId: method === "transfer" ? bankId : null,
      });
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast(
        `Pengajuan add-on kuota ${res.data.invoiceNumber} dibuat (Total: ${formatRupiah(res.data.totalDueIdr, { withSpace: true })}).`,
        "success"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <h2 className="text-base font-semibold text-neutral-900">
          Kuota Kirim Email &amp; Beli Kuota Add-On
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Kuota paket dipakai lebih dulu tiap periode; kuota add-on tidak hangus saat perpanjangan.
        </p>
      </CardHeader>
      <CardBody className="space-y-5">
        {/* Kartu Kuota Terpisah per Jenis */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1">
            <p className="text-xs font-semibold text-neutral-500 uppercase">
              Kirim Dokumen Tunggal
            </p>
            <p className="text-sm font-bold text-neutral-900">
              Kuota Paket:{" "}
              {planRemainingSingle === null ? "Tanpa batas" : `${planRemainingSingle} kirim`}
            </p>
            <p className="text-xs text-primary-700 font-semibold">
              Add-On Tersimpan: {addonRemainingSingle} kirim ({formatRupiah(priceSingleIdr)}/kirim)
            </p>
          </div>
          <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1">
            <p className="text-xs font-semibold text-neutral-500 uppercase">
              Kirim Paket Dokumen
            </p>
            <p className="text-sm font-bold text-neutral-900">
              Kuota Paket:{" "}
              {planRemainingPackage === null ? "Tanpa batas" : `${planRemainingPackage} kirim`}
            </p>
            <p className="text-xs text-primary-700 font-semibold">
              Add-On Tersimpan: {addonRemainingPackage} kirim ({formatRupiah(pricePackageIdr)}/kirim)
            </p>
          </div>
        </div>

        {/* Form Beli Kuota */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-3 border-t border-neutral-100">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Jumlah Kirim Tunggal ({formatRupiah(priceSingleIdr)}/kirim)
              </label>
              <input
                type="number"
                min={0}
                value={singleQty}
                onChange={(e) => setSingleQty(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Jumlah Kirim Paket ({formatRupiah(pricePackageIdr)}/kirim)
              </label>
              <input
                type="number"
                min={0}
                value={packageQty}
                onChange={(e) => setPackageQty(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-neutral-700">
            <input
              type="checkbox"
              checked={useBalance}
              onChange={(e) => setUseBalance(e.target.checked)}
            />
            Gunakan saldo topup tersedia
          </label>

          {!preview.isFullyCoveredByBalance && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex gap-2">
                {(["transfer", "qris"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`flex-1 py-2 text-xs font-semibold rounded-xl border ${
                      method === m
                        ? "border-primary bg-primary-light text-primary-700"
                        : "border-neutral-200 bg-white text-neutral-600"
                    }`}
                  >
                    {m === "transfer" ? "Transfer Bank" : "QRIS"}
                  </button>
                ))}
              </div>
              {method === "transfer" && banks.length > 0 && (
                <select
                  value={bankId}
                  onChange={(e) => setBankId(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-neutral-300 bg-white"
                >
                  {banks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bankName} — {b.accountNumber}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {!validation.valid && (
            <p className="text-xs text-warning-700 bg-warning-light px-3 py-2 rounded-xl">
              {validation.message}
            </p>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
            <p className="text-xs text-neutral-600">
              Subtotal: <strong>{formatRupiah(validation.subtotalIdr, { withSpace: true })}</strong>{" "}
              &middot; Fee: <strong>{formatRupiah(preview.feeAmountIdr, { withSpace: true })}</strong>{" "}
              &middot; Total (+ kode unik):{" "}
              <strong className="text-primary-700">
                {formatRupiah(preview.totalDueIdr, { withSpace: true })}
              </strong>
            </p>
            <Button
              type="submit"
              loading={submitting}
              disabled={!validation.valid}
            >
              Beli Kuota (KUO)
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
