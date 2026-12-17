"use client";

import React, { useState } from "react";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useToast } from "@/components/ui/toast-host";
import { formatRupiah } from "@/lib/format/idr";
import { toggleSuspendAction } from "./actions";

export interface AdminTenantRow {
  id: string;
  name: string;
  npsn: string;
  status: string;
  topupBalanceIdr: number;
  uniqueBalanceIdr: number;
  legalAcceptedAtIso: string | null;
  legalAcceptedVersion: string | null;
}

function formatLegalDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function TenantAdminClient({ rows }: { rows: AdminTenantRow[] }) {
  const { showToast } = useToast();
  const [target, setTarget] = useState<AdminTenantRow | null>(null);
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    if (!target) return;
    const suspend = target.status !== "suspended";
    setBusy(true);
    try {
      const res = await toggleSuspendAction(target.id, suspend);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast(
        suspend
          ? `Tenant ${target.name} ditangguhkan.`
          : `Tenant ${target.name} berhasil dipulihkan (${res.data.status}).`,
        "success"
      );
      setTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Card>
        <CardBody className="p-0 overflow-x-auto">
          {rows.length === 0 ? (
            <p className="p-6 text-sm text-neutral-500 text-center">
              Belum ada tenant terdaftar.
            </p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="px-4 py-3">Sekolah / Madrasah</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Saldo Topup / Unik</th>
                  <th className="px-4 py-3">Persetujuan Legal</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-neutral-900">{r.name}</p>
                      <p className="text-xs text-neutral-500 font-mono">NPSN: {r.npsn}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold uppercase">{r.status}</td>
                    <td className="px-4 py-3 text-xs tabular-nums">
                      {formatRupiah(r.topupBalanceIdr)} / {formatRupiah(r.uniqueBalanceIdr)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {r.legalAcceptedAtIso ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-success-light text-success-700">
                            {r.legalAcceptedVersion ? `v${r.legalAcceptedVersion}` : "Disetujui"}
                          </span>
                          <p className="text-[11px] text-neutral-500 tabular-nums">
                            {formatLegalDate(r.legalAcceptedAtIso)} WIB
                          </p>
                        </div>
                      ) : (
                        <span className="text-[11px] text-neutral-400">
                          Belum tercatat
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant={r.status === "suspended" ? "secondary" : "danger"}
                        size="sm"
                        onClick={() => setTarget(r)}
                      >
                        {r.status === "suspended" ? "Pulihkan" : "Suspend"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      <ConfirmModal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        onConfirm={handleConfirm}
        danger={target?.status !== "suspended"}
        loading={busy}
        title={
          target?.status === "suspended"
            ? `Pulihkan ${target.name}?`
            : `Suspend ${target?.name}?`
        }
        message={
          target?.status === "suspended"
            ? "Akses tenant akan dipulihkan sesuai status langganan atau trial yang berlaku."
            : "Staf sekolah akan langsung keluar dan Admin Sekolah diturunkan ke mode hanya-baca pada request berikutnya."
        }
        confirmLabel={target?.status === "suspended" ? "Ya, Pulihkan" : "Ya, Suspend"}
      />
    </>
  );
}
