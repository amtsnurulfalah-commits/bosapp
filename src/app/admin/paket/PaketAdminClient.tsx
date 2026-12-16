"use client";

import React, { useState } from "react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/toast-host";
import type { PlanRecord } from "@/lib/db/repositories/platform";
import { formatRupiah } from "@/lib/format/idr";
import { upsertPlanAction } from "./actions";

export function PaketAdminClient({ plans }: { plans: PlanRecord[] }) {
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [priceIdr, setPriceIdr] = useState(150_000);
  const [durationUnit, setDurationUnit] = useState<"day" | "month">("month");
  const [durationValue, setDurationValue] = useState(1);
  const [accountLimit, setAccountLimit] = useState(3);
  const [featurePackagePrint, setFeaturePackagePrint] = useState(true);
  const [featureEmailSend, setFeatureEmailSend] = useState(true);
  const [emailQuotaSingle, setEmailQuotaSingle] = useState<string>("20");
  const [emailQuotaPackage, setEmailQuotaPackage] = useState<string>("5");
  const [renewalDiscountPercent, setRenewalDiscountPercent] = useState(10);
  const [displayOrder, setDisplayOrder] = useState(plans.length + 1);
  const [visibleOnLanding, setVisibleOnLanding] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await upsertPlanAction({
        name,
        priceIdr,
        durationUnit,
        durationValue,
        accountLimit,
        featurePackagePrint,
        featureEmailSend,
        emailQuotaSingle: emailQuotaSingle.trim() === "" ? null : Number(emailQuotaSingle),
        emailQuotaPackage: emailQuotaPackage.trim() === "" ? null : Number(emailQuotaPackage),
        renewalDiscountPercent,
        displayOrder,
        visibleOnLanding,
      });
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast("Paket baru berhasil ditambahkan ke katalog.", "success");
      setName("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-neutral-900">
            Katalog Paket ({plans.length})
          </h2>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-neutral-50 border-y border-neutral-200 text-xs uppercase text-neutral-500">
              <tr>
                <th className="px-4 py-3">Nama Paket</th>
                <th className="px-4 py-3">Harga</th>
                <th className="px-4 py-3">Durasi &amp; Akun</th>
                <th className="px-4 py-3">Fitur &amp; Kuota</th>
                <th className="px-4 py-3">Landing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {plans.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold text-neutral-900">
                    {p.name}{" "}
                    {p.isTrial && (
                      <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-info-light text-info-700">
                        TRIAL
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {formatRupiah(p.priceIdr, { withSpace: true })}
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-600">
                    {p.durationValue} {p.durationUnit === "day" ? "hari" : "bulan"} &middot; maks{" "}
                    {p.accountLimit} akun
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-600">
                    Paket: {p.featurePackagePrint ? "Ya" : "Tidak"} &middot; Email:{" "}
                    {p.featureEmailSend
                      ? `${p.emailQuotaSingle ?? "∞"} tunggal / ${p.emailQuotaPackage ?? "∞"} paket`
                      : "Tidak"}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {p.visibleOnLanding ? "Tampil" : "Tersembunyi"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-neutral-900">Tambah Paket Baru</h2>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <input
              required
              placeholder="Nama paket (mis. Paket Semester)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            />
            <input
              type="number"
              min={0}
              placeholder="Harga (Rp)"
              value={priceIdr}
              onChange={(e) => setPriceIdr(Number(e.target.value) || 0)}
              className="px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            />
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                value={durationValue}
                onChange={(e) => setDurationValue(Number(e.target.value) || 1)}
                className="w-20 px-3 py-2 rounded-xl border border-neutral-300 bg-white"
              />
              <select
                value={durationUnit}
                onChange={(e) => setDurationUnit(e.target.value as "day" | "month")}
                className="flex-1 px-3 py-2 rounded-xl border border-neutral-300 bg-white"
              >
                <option value="month">Bulan</option>
                <option value="day">Hari</option>
              </select>
            </div>
            <input
              type="number"
              min={1}
              placeholder="Batas Akun"
              value={accountLimit}
              onChange={(e) => setAccountLimit(Number(e.target.value) || 1)}
              className="px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            />
            <input
              type="number"
              min={0}
              max={100}
              placeholder="Diskon Perpanjangan (%)"
              value={renewalDiscountPercent}
              onChange={(e) => setRenewalDiscountPercent(Number(e.target.value) || 0)}
              className="px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            />
            <input
              type="number"
              placeholder="Urutan Tampilan"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value) || 0)}
              className="px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            />
            <input
              placeholder="Kuota Email Tunggal (kosong = tanpa batas)"
              value={emailQuotaSingle}
              onChange={(e) => setEmailQuotaSingle(e.target.value)}
              className="px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            />
            <input
              placeholder="Kuota Email Paket (kosong = tanpa batas)"
              value={emailQuotaPackage}
              onChange={(e) => setEmailQuotaPackage(e.target.value)}
              className="px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            />
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={featurePackagePrint}
                  onChange={(e) => setFeaturePackagePrint(e.target.checked)}
                />
                Cetak Paket
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={featureEmailSend}
                  onChange={(e) => setFeatureEmailSend(e.target.checked)}
                />
                Kirim Email
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={visibleOnLanding}
                  onChange={(e) => setVisibleOnLanding(e.target.checked)}
                />
                Tampil di Landing
              </label>
            </div>
            <div className="sm:col-span-3 flex justify-end">
              <Button type="submit" loading={saving}>
                Simpan Paket Baru
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
