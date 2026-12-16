"use client";

import React, { useState } from "react";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/toast-host";
import { formatRupiah } from "@/lib/format/idr";
import { formatDateID } from "@/lib/format/date";
import {
  approvePaymentAction,
  getProofSignedUrlAction,
  rejectPaymentAction,
} from "./actions";

export interface AdminPaymentRow {
  id: string;
  invoiceNumber: string;
  kind: "package" | "topup" | "quota_addon";
  status: "pending_verification" | "approved" | "rejected" | "cancelled";
  schoolName: string;
  totalDueIdr: number;
  paymentMethod: "transfer" | "qris" | null;
  proofPath: string | null;
  rejectionReason: string | null;
  createdAt: string;
}

export function PembayaranAdminClient({ rows }: { rows: AdminPaymentRow[] }) {
  const { showToast } = useToast();
  const [approveTarget, setApproveTarget] = useState<AdminPaymentRow | null>(null);
  const [receivedInput, setReceivedInput] = useState(0);
  const [rejectTarget, setRejectTarget] = useState<AdminPaymentRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const openApprove = (row: AdminPaymentRow) => {
    setApproveTarget(row);
    setReceivedInput(row.totalDueIdr);
  };

  const handleApprove = async () => {
    if (!approveTarget) return;
    setBusy(true);
    try {
      const res = await approvePaymentAction(approveTarget.id, receivedInput);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast(`Pengajuan ${res.data.invoiceNumber} disetujui.`, "success");
      setApproveTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    setBusy(true);
    try {
      const res = await rejectPaymentAction(rejectTarget.id, rejectReason);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      showToast(`Pengajuan ${res.data.invoiceNumber} ditolak.`, "info");
      setRejectTarget(null);
      setRejectReason("");
    } finally {
      setBusy(false);
    }
  };

  const handlePreviewProof = async (path: string) => {
    const res = await getProofSignedUrlAction(path);
    if (res.ok && res.data.url) {
      setProofUrl(res.data.url);
    } else {
      showToast("Gagal membuka pratinjau bukti pembayaran.", "error");
    }
  };

  return (
    <>
      <Card>
        <CardBody className="p-0 overflow-x-auto">
          {rows.length === 0 ? (
            <p className="p-6 text-sm text-neutral-500 text-center">
              Tidak ada pengajuan pembayaran yang sesuai filter.
            </p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="px-4 py-3">Nomor Tagih &amp; Tenant</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-bold text-neutral-900">
                        {r.invoiceNumber}
                      </p>
                      <p className="text-xs text-neutral-700">{r.schoolName}</p>
                      <p className="text-[11px] text-neutral-400">
                        {formatDateID(r.createdAt)} &middot; {r.kind} &middot;{" "}
                        {r.paymentMethod || "saldo penuh"}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums">
                      {formatRupiah(r.totalDueIdr, { withSpace: true })}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">{r.status}</td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      {r.proofPath && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handlePreviewProof(r.proofPath!)}
                        >
                          Bukti
                        </Button>
                      )}
                      {r.status === "pending_verification" && (
                        <>
                          <Button size="sm" onClick={() => openApprove(r)}>
                            Setujui
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => setRejectTarget(r)}
                          >
                            Tolak
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      <Modal open={Boolean(approveTarget)} onClose={() => setApproveTarget(null)}>
        <div className="p-6 space-y-4">
          <h2 className="text-base font-bold text-neutral-900">
            Verifikasi Pembayaran {approveTarget?.invoiceNumber}
          </h2>
          <p className="text-xs text-neutral-600">
            Nominal yang diterima <strong>HARUS sama persis</strong> dengan tagihan:{" "}
            <strong>
              {formatRupiah(approveTarget?.totalDueIdr ?? 0, { withSpace: true })}
            </strong>
            .
          </p>
          <input
            type="number"
            value={receivedInput}
            onChange={(e) => setReceivedInput(Math.floor(Number(e.target.value) || 0))}
            className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-300"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setApproveTarget(null)}>
              Batal
            </Button>
            <Button loading={busy} onClick={() => void handleApprove()}>
              Konfirmasi Setuju
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)}>
        <div className="p-6 space-y-4">
          <h2 className="text-base font-bold text-neutral-900">
            Tolak Pembayaran {rejectTarget?.invoiceNumber}
          </h2>
          <textarea
            rows={3}
            placeholder="Tuliskan alasan penolakan (wajib, akan dilihat tenant)..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-300"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejectTarget(null)}>
              Batal
            </Button>
            <Button variant="danger" loading={busy} onClick={() => void handleReject()}>
              Tolak Pengajuan
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(proofUrl)} onClose={() => setProofUrl(null)} maxWidthClass="max-w-xl">
        <div className="p-4 space-y-3">
          {proofUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={proofUrl} alt="Bukti Pembayaran" className="w-full rounded-xl" />
          )}
          <div className="flex justify-end">
            <Button variant="secondary" onClick={() => setProofUrl(null)}>
              Tutup
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
