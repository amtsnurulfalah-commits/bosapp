"use client";

import React, { useState } from "react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/toast-host";
import type { PlanRecord } from "@/lib/db/repositories/platform";
import { manualActivateAction, manualAdjustBalanceAction } from "./actions";

export interface TenantOption {
  id: string;
  name: string;
}

export function PenyesuaianAdminClient({
  tenants,
  plans,
}: {
  tenants: TenantOption[];
  plans: PlanRecord[];
}) {
  const { showToast } = useToast();
  const paidPlans = plans.filter((p) => !p.isTrial);

  const [subSchoolId, setSubSchoolId] = useState(tenants[0]?.id ?? "");
  const [subPlanId, setSubPlanId] = useState(paidPlans[0]?.id ?? "");
  const [subNote, setSubNote] = useState("");
  const [busySub, setBusySub] = useState(false);

  const [balSchoolId, setBalSchoolId] = useState(tenants[0]?.id ?? "");
  const [balType, setBalType] = useState<"topup" | "unique_code">("topup");
  const [balDelta, setBalDelta] = useState(0);
  const [balNote, setBalNote] = useState("");
  const [busyBal, setBusyBal] = useState(false);

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusySub(true);
    try {
      const res = await manualActivateAction(subSchoolId, subPlanId, subNote);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast("Langganan manual berhasil diaktifkan.", "success");
      setSubNote("");
    } finally {
      setBusySub(false);
    }
  };

  const handleBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyBal(true);
    try {
      const res = await manualAdjustBalanceAction(balSchoolId, balType, balDelta, balNote);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast("Penyesuaian saldo berhasil dicatat.", "success");
      setBalDelta(0);
      setBalNote("");
    } finally {
      setBusyBal(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-neutral-900">
            Aktivasi / Perpanjangan Langganan Manual
          </h2>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleActivate} className="space-y-4 text-sm">
            <select
              value={subSchoolId}
              onChange={(e) => setSubSchoolId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <select
              value={subPlanId}
              onChange={(e) => setSubPlanId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            >
              {paidPlans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.durationValue} {p.durationUnit === "day" ? "hari" : "bulan"})
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              required
              placeholder="Keterangan penyesuaian (wajib)"
              value={subNote}
              onChange={(e) => setSubNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            />
            <Button type="submit" fullWidth loading={busySub}>
              Aktifkan / Perpanjang Langganan
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-neutral-900">
            Penyesuaian Saldo Manual (+/-)
          </h2>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleBalance} className="space-y-4 text-sm">
            <select
              value={balSchoolId}
              onChange={(e) => setBalSchoolId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <select
              value={balType}
              onChange={(e) => setBalType(e.target.value as "topup" | "unique_code")}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            >
              <option value="topup">Saldo Topup</option>
              <option value="unique_code">Saldo Kode Unik</option>
            </select>
            <input
              type="number"
              required
              placeholder="Nominal delta (+/- Rp, mis. 50000 atau -10000)"
              value={balDelta}
              onChange={(e) => setBalDelta(Math.trunc(Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            />
            <textarea
              rows={2}
              required
              placeholder="Keterangan penyesuaian saldo (wajib)"
              value={balNote}
              onChange={(e) => setBalNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
            />
            <Button type="submit" variant="secondary" fullWidth loading={busyBal}>
              Simpan Penyesuaian Saldo
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
