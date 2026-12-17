"use client";

import React, { useMemo, useState } from "react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { LightboxImage } from "@/components/ui/LightboxImage";
import { useToast } from "@/components/ui/toast-host";
import { buildProtectedProofUrl } from "@/lib/media-access";
import { formatRupiah } from "@/lib/format/idr";
import { formatDateID } from "@/lib/format/date";
import {
  calculateBilling,
  TOPUP_MAX_IDR,
  TOPUP_MIN_IDR,
  validateUniqueBalanceUsage,
  type FeeConfig,
} from "@/lib/billing/calc";
import type { BankAccountRecord, PlanRecord } from "@/lib/db/repositories/platform";
import {
  cancelSubmissionAction,
  submitPackageAction,
  submitTopupAction,
  uploadProofAction,
} from "./actions";

export interface SubmissionSummary {
  id: string;
  kind: "package" | "topup" | "quota_addon";
  status: "pending_verification" | "approved" | "rejected" | "cancelled";
  invoiceNumber: string;
  totalDueIdr: number;
  feeAmountIdr: number;
  uniqueCodeIdr: number;
  paymentMethod: "transfer" | "qris" | null;
  proofPath: string | null;
  rejectionReason: string | null;
  createdAt: string;
}

export interface BalanceTxSummary {
  id: string;
  balanceType: "topup" | "unique_code";
  direction: "in" | "out";
  amountIdr: number;
  kind: string;
  note: string;
  createdAt: string;
}

export interface LangganankuClientProps {
  plans: PlanRecord[];
  banks: BankAccountRecord[];
  feeConfig: FeeConfig;
  qrisUrl: string | null;
  topupBalanceIdr: number;
  uniqueBalanceIdr: number;
  isRenewalEligible: boolean;
  submissions: SubmissionSummary[];
  balanceTxs: BalanceTxSummary[];
  timezone: string;
}

const STATUS_BADGE: Record<SubmissionSummary["status"], { label: string; cls: string }> = {
  pending_verification: { label: "Menunggu Verifikasi", cls: "bg-warning-light text-warning-700" },
  approved: { label: "Disetujui", cls: "bg-success-light text-success-700" },
  rejected: { label: "Ditolak", cls: "bg-error-light text-error-700" },
  cancelled: { label: "Dibatalkan", cls: "bg-neutral-100 text-neutral-600" },
};

export function LangganankuClient({
  plans,
  banks,
  feeConfig,
  qrisUrl,
  topupBalanceIdr,
  uniqueBalanceIdr,
  isRenewalEligible,
  submissions,
  balanceTxs,
  timezone,
}: LangganankuClientProps) {
  const { showToast } = useToast();
  const paidPlans = useMemo(() => plans.filter((p) => !p.isTrial), [plans]);

  // Form Pengajuan Paket
  const [selectedPlanId, setSelectedPlanId] = useState(paidPlans[0]?.id ?? "");
  const [useBalance, setUseBalance] = useState(false);
  const [reqUnique, setReqUnique] = useState(0);
  const [pkgMethod, setPkgMethod] = useState<"transfer" | "qris">("transfer");
  const [pkgBankId, setPkgBankId] = useState(banks[0]?.id ?? "");
  const [submittingPkg, setSubmittingPkg] = useState(false);

  // Form Topup
  const [topupAmount, setTopupAmount] = useState(100_000);
  const [topupMethod, setTopupMethod] = useState<"transfer" | "qris">("transfer");
  const [topupBankId, setTopupBankId] = useState(banks[0]?.id ?? "");
  const [submittingTopup, setSubmittingTopup] = useState(false);

  // Batal, Unggah & Pratinjau Bukti
  const [cancelTarget, setCancelTarget] = useState<SubmissionSummary | null>(null);
  const [busyCancel, setBusyCancel] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [proofPreview, setProofPreview] = useState<{
    url: string;
    caption: string;
  } | null>(null);

  const selectedPlan = paidPlans.find((p) => p.id === selectedPlanId);
  const uniqueCheck = validateUniqueBalanceUsage(reqUnique, uniqueBalanceIdr);

  const pkgPreview = useMemo(() => {
    if (!selectedPlan) return null;
    return calculateBilling({
      kind: "package",
      basePriceIdr: selectedPlan.priceIdr,
      renewalDiscountPercent: isRenewalEligible ? selectedPlan.renewalDiscountPercent : 0,
      availableTopupBalanceIdr: topupBalanceIdr,
      availableUniqueBalanceIdr: uniqueBalanceIdr,
      useBalance,
      requestedUniqueBalanceIdr: uniqueCheck.valid ? reqUnique : 0,
      paymentMethod: pkgMethod,
      feeConfig,
      uniqueCodeIdr: 0,
    });
  }, [
    selectedPlan,
    isRenewalEligible,
    topupBalanceIdr,
    uniqueBalanceIdr,
    useBalance,
    uniqueCheck.valid,
    reqUnique,
    pkgMethod,
    feeConfig,
  ]);

  const topupPreview = useMemo(
    () =>
      calculateBilling({
        kind: "topup",
        basePriceIdr: topupAmount,
        paymentMethod: topupMethod,
        feeConfig,
        uniqueCodeIdr: 0,
      }),
    [topupAmount, topupMethod, feeConfig]
  );

  const handleSubmitPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlanId) return;
    if (useBalance && !uniqueCheck.valid) {
      showToast(uniqueCheck.message || "Nominal saldo kode unik tidak valid.", "error");
      return;
    }
    setSubmittingPkg(true);
    try {
      const res = await submitPackageAction({
        planId: selectedPlanId,
        useBalance,
        requestedUniqueBalanceIdr: useBalance ? reqUnique : 0,
        paymentMethod: pkgPreview?.isFullyCoveredByBalance ? null : pkgMethod,
        bankAccountId: pkgMethod === "transfer" ? pkgBankId : null,
      });
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast(
        `Pengajuan ${res.data.invoiceNumber} dibuat (Total: ${formatRupiah(res.data.totalDueIdr, { withSpace: true })}).`,
        "success"
      );
    } finally {
      setSubmittingPkg(false);
    }
  };

  const handleSubmitTopup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingTopup(true);
    try {
      const res = await submitTopupAction({
        amountIdr: topupAmount,
        paymentMethod: topupMethod,
        bankAccountId: topupMethod === "transfer" ? topupBankId : null,
      });
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast(
        `Pengajuan topup ${res.data.invoiceNumber} dibuat (Total transfer: ${formatRupiah(res.data.totalDueIdr, { withSpace: true })}).`,
        "success"
      );
    } finally {
      setSubmittingTopup(false);
    }
  };

  const handleUploadProof = async (submissionId: string, file: File | null) => {
    if (!file) return;
    setUploadingId(submissionId);
    try {
      const fd = new FormData();
      fd.append("submissionId", submissionId);
      fd.append("file", file);
      const res = await uploadProofAction(fd);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast("Bukti pembayaran berhasil diunggah.", "success");
    } finally {
      setUploadingId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setBusyCancel(true);
    try {
      const res = await cancelSubmissionAction(cancelTarget.id);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast(
        `Pengajuan ${cancelTarget.invoiceNumber} dibatalkan dan saldo tertahan dikembalikan.`,
        "info"
      );
      setCancelTarget(null);
    } finally {
      setBusyCancel(false);
    }
  };

  const topupTxs = balanceTxs.filter((t) => t.balanceType === "topup");
  const uniqueTxs = balanceTxs.filter((t) => t.balanceType === "unique_code");

  return (
    <div className="space-y-6">
      {/* Kartu Saldo Dua Tipe */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <CardBody>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Saldo Topup
            </p>
            <p className="mt-2 text-2xl font-extrabold text-neutral-900 tabular-nums">
              {formatRupiah(topupBalanceIdr, { withSpace: true })}
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Dipakai otomatis lebih dulu saat mengajukan paket atau add-on kuota.
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Saldo Kode Unik
            </p>
            <p className="mt-2 text-2xl font-extrabold text-primary tabular-nums">
              {formatRupiah(uniqueBalanceIdr, { withSpace: true })}
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Akumulasi kode unik paket/add-on. Dapat dipakai min Rp5.000, maks 25% per pengajuan.
            </p>
          </CardBody>
        </Card>
      </div>

      {/* Form Pengajuan Paket & Form Topup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-neutral-900">
              Beli / Perpanjang Paket
            </h2>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSubmitPackage} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Pilih Paket
                </label>
                <select
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-300 bg-white"
                >
                  {paidPlans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatRupiah(p.priceIdr, { withSpace: true })} ({p.durationValue}{" "}
                      {p.durationUnit === "day" ? "hari" : "bulan"}, maks {p.accountLimit} akun)
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-neutral-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useBalance}
                  onChange={(e) => setUseBalance(e.target.checked)}
                />
                Gunakan saldo (Saldo Topup dipakai penuh otomatis lebih dulu)
              </label>

              {useBalance && uniqueBalanceIdr >= 5000 && (
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Tambahan Saldo Kode Unik (opsional, maks{" "}
                    {formatRupiah(uniqueCheck.maxAllowedIdr, { withSpace: true })})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={uniqueCheck.maxAllowedIdr}
                    value={reqUnique}
                    onChange={(e) => setReqUnique(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-300 bg-white"
                  />
                  {!uniqueCheck.valid && (
                    <p className="mt-1 text-xs text-error">{uniqueCheck.message}</p>
                  )}
                </div>
              )}

              {pkgPreview && !pkgPreview.isFullyCoveredByBalance && (
                <div className="space-y-2.5">
                  <div className="flex gap-2">
                    {(["transfer", "qris"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPkgMethod(m)}
                        className={`flex-1 py-2 text-xs font-semibold rounded-xl border ${
                          pkgMethod === m
                            ? "border-primary bg-primary-light text-primary-700"
                            : "border-neutral-200 bg-white text-neutral-600"
                        }`}
                      >
                        {m === "transfer" ? "Transfer Bank" : "QRIS"}
                      </button>
                    ))}
                  </div>
                  {pkgMethod === "transfer" && banks.length > 0 && (
                    <select
                      value={pkgBankId}
                      onChange={(e) => setPkgBankId(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 bg-white"
                    >
                      {banks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.bankName} — {b.accountNumber} a.n. {b.holderName}
                        </option>
                      ))}
                    </select>
                  )}
                  {pkgMethod === "qris" && qrisUrl && (
                    <div className="flex justify-center">
                      <LightboxImage
                        src={qrisUrl}
                        alt="QRIS BOSAPP"
                        caption="QRIS Pembayaran BOSAPP"
                        wrapperClassName="w-40 h-40 rounded-xl border border-neutral-200 bg-white p-1"
                        imgClassName="w-full h-full object-contain"
                        fallbackText="QRIS tidak tersedia"
                      />
                    </div>
                  )}
                </div>
              )}

              {pkgPreview && (
                <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span>Harga Paket</span>
                    <span>{formatRupiah(pkgPreview.basePriceIdr, { withSpace: true })}</span>
                  </div>
                  {pkgPreview.discountAmountIdr > 0 && (
                    <div className="flex justify-between text-success-700">
                      <span>Diskon Perpanjangan</span>
                      <span>-{formatRupiah(pkgPreview.discountAmountIdr, { withSpace: true })}</span>
                    </div>
                  )}
                  {pkgPreview.totalSaldoUsedIdr > 0 && (
                    <div className="flex justify-between text-success-700">
                      <span>Pemakaian Saldo</span>
                      <span>-{formatRupiah(pkgPreview.totalSaldoUsedIdr, { withSpace: true })}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Biaya Layanan (Fee)</span>
                    <span>{formatRupiah(pkgPreview.feeAmountIdr, { withSpace: true })}</span>
                  </div>
                  <div className="flex justify-between font-bold text-neutral-900 pt-1 border-t border-neutral-200">
                    <span>Estimasi Total (+ kode unik acak)</span>
                    <span>{formatRupiah(pkgPreview.totalDueIdr, { withSpace: true })}</span>
                  </div>
                </div>
              )}

              <Button type="submit" fullWidth loading={submittingPkg}>
                Ajukan Pembelian Paket
              </Button>
            </form>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-neutral-900">Topup Saldo</h2>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSubmitTopup} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Nominal Topup (Rp10.000 – Rp2.000.000)
                </label>
                <input
                  type="number"
                  min={TOPUP_MIN_IDR}
                  max={TOPUP_MAX_IDR}
                  step={1000}
                  value={topupAmount}
                  onChange={(e) => setTopupAmount(Math.floor(Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-300 bg-white"
                />
              </div>

              <div className="flex gap-2">
                {(["transfer", "qris"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTopupMethod(m)}
                    className={`flex-1 py-2 text-xs font-semibold rounded-xl border ${
                      topupMethod === m
                        ? "border-primary bg-primary-light text-primary-700"
                        : "border-neutral-200 bg-white text-neutral-600"
                    }`}
                  >
                    {m === "transfer" ? "Transfer Bank (Bebas Fee)" : "QRIS (Fee bila >Rp500rb)"}
                  </button>
                ))}
              </div>

              {topupMethod === "transfer" && banks.length > 0 && (
                <select
                  value={topupBankId}
                  onChange={(e) => setTopupBankId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 bg-white"
                >
                  {banks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bankName} — {b.accountNumber} a.n. {b.holderName}
                    </option>
                  ))}
                </select>
              )}

              <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs space-y-1">
                <div className="flex justify-between">
                  <span>Nominal Topup</span>
                  <span>{formatRupiah(topupPreview.basePriceIdr, { withSpace: true })}</span>
                </div>
                <div className="flex justify-between">
                  <span>Biaya Layanan (Fee)</span>
                  <span>{formatRupiah(topupPreview.feeAmountIdr, { withSpace: true })}</span>
                </div>
                <div className="flex justify-between font-bold text-neutral-900 pt-1 border-t border-neutral-200">
                  <span>Estimasi (+ kode unik masuk ke saldo)</span>
                  <span>{formatRupiah(topupPreview.totalDueIdr, { withSpace: true })}</span>
                </div>
              </div>

              <Button type="submit" variant="secondary" fullWidth loading={submittingTopup}>
                Ajukan Topup Saldo
              </Button>
            </form>
          </CardBody>
        </Card>
      </div>

      {/* Riwayat Pengajuan Pembayaran */}
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-neutral-900">
            Riwayat Pengajuan Pembayaran
          </h2>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {submissions.length === 0 ? (
            <p className="p-6 text-sm text-neutral-500 text-center">
              Belum ada riwayat pengajuan pembayaran.
            </p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-neutral-50 border-y border-neutral-200 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="px-4 py-3">Nomor Tagih</th>
                  <th className="px-4 py-3">Total Bayar</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {submissions.map((s) => {
                  const badge = STATUS_BADGE[s.status];
                  return (
                    <tr key={s.id}>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-bold text-neutral-900">
                          {s.invoiceNumber}
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          {formatDateID(s.createdAt, timezone)} &middot;{" "}
                          {s.kind === "package"
                            ? "Paket"
                            : s.kind === "topup"
                              ? "Topup"
                              : "Add-on Kuota"}
                        </p>
                        {s.rejectionReason && (
                          <p className="mt-1 text-xs text-error-700 bg-error-light px-2 py-1 rounded">
                            Alasan ditolak: {s.rejectionReason}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums">
                        {formatRupiah(s.totalDueIdr, { withSpace: true })}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        <a
                          href={`/api/invoices/${s.id}`}
                          className="inline-flex px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-primary-light text-primary-700 hover:bg-primary-100"
                        >
                          Unduh Invoice
                        </a>
                        {s.proofPath && (
                          <button
                            type="button"
                            onClick={() => {
                              const url = buildProtectedProofUrl(s.proofPath);
                              if (url) {
                                setProofPreview({
                                  url,
                                  caption: `Bukti Pembayaran — ${s.invoiceNumber}`,
                                });
                              }
                            }}
                            className="inline-flex px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-info-light text-info-700 hover:bg-info-light/80"
                          >
                            Lihat Bukti
                          </button>
                        )}
                        {s.status === "pending_verification" && s.totalDueIdr > 0 && (
                          <label className="inline-flex px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-neutral-100 text-neutral-700 hover:bg-neutral-200 cursor-pointer">
                            {uploadingId === s.id
                              ? "Mengunggah..."
                              : s.proofPath
                                ? "Ganti Bukti"
                                : "Unggah Bukti"}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={(e) =>
                                void handleUploadProof(s.id, e.target.files?.[0] ?? null)
                              }
                            />
                          </label>
                        )}
                        {s.status === "pending_verification" && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(s)}
                            className="inline-flex px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-error-light/70 text-error hover:bg-error-light"
                          >
                            Batalkan
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      {/* Riwayat Mutasi Saldo Terpisah per Tipe */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[
          { title: "Mutasi Saldo Topup", items: topupTxs },
          { title: "Mutasi Saldo Kode Unik", items: uniqueTxs },
        ].map((grp) => (
          <Card key={grp.title}>
            <CardHeader>
              <h3 className="text-sm font-semibold text-neutral-900">{grp.title}</h3>
            </CardHeader>
            <CardBody>
              {grp.items.length === 0 ? (
                <p className="text-xs text-neutral-500">Belum ada mutasi.</p>
              ) : (
                <ul className="divide-y divide-neutral-100 text-xs">
                  {grp.items.slice(0, 15).map((tx) => (
                    <li key={tx.id} className="py-2 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-neutral-800">{tx.note || tx.kind}</p>
                        <p className="text-[11px] text-neutral-400">
                          {formatDateID(tx.createdAt, timezone)}
                        </p>
                      </div>
                      <span
                        className={`font-bold tabular-nums ${
                          tx.direction === "in" ? "text-success-700" : "text-error-700"
                        }`}
                      >
                        {tx.direction === "in" ? "+" : "-"}
                        {formatRupiah(tx.amountIdr)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        ))}
      </div>

      <ConfirmModal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        danger
        loading={busyCancel}
        title="Batalkan pengajuan ini?"
        message={`Pengajuan ${cancelTarget?.invoiceNumber} akan dibatalkan dan seluruh saldo tertahan (jika ada) akan dikembalikan otomatis.`}
        confirmLabel="Ya, Batalkan"
      />

      <ImageLightbox
        open={Boolean(proofPreview)}
        src={proofPreview?.url ?? null}
        alt={proofPreview?.caption ?? "Bukti Pembayaran"}
        caption={proofPreview?.caption}
        onClose={() => setProofPreview(null)}
      />
    </div>
  );
}
