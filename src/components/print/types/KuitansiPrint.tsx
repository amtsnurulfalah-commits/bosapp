import React from "react";
import type { DocumentRecord } from "@/lib/documents/queries";
import { formatDateID } from "@/lib/format/date";
import { KopHeader, type PrintSchoolProfile } from "../KopHeader";

function formatKuitansiAmount(amount: number): string {
  const num = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(
    Math.floor(amount)
  );
  return `Rp. ${num},00-`;
}

export function KuitansiPrint({
  doc,
  school,
}: {
  doc: DocumentRecord;
  school: PrintSchoolProfile;
}) {
  if (doc.data.type !== "Kuitansi") return null;
  const d = doc.data;
  const headLabel =
    school.institutionType === "madrasah" ? "Kepala Madrasah" : "Kepala Sekolah";

  return (
    <article className="print-area doc-Kuitansi">
      <KopHeader school={school} />

      <div className="doc-title">KUITANSI / BUKTI PEMBAYARAN</div>
      <div className="doc-number">Nomor: {doc.documentNumber}</div>

      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          marginBottom: "12px",
          fontSize: "10pt",
        }}
      >
        <tbody>
          <tr>
            <td style={{ width: "160px", padding: "3px 0" }}>No. Bukti Kas</td>
            <td style={{ width: "12px" }}>:</td>
            <td>{d.proofNo || "-"}</td>
            <td style={{ width: "140px" }}>Tanggal Pembukuan</td>
            <td style={{ width: "12px" }}>:</td>
            <td>{formatDateID(d.bookkeepingDate, school.timezone)}</td>
          </tr>
          <tr>
            <td style={{ padding: "3px 0" }}>Kode Kegiatan</td>
            <td>:</td>
            <td colSpan={4}>{d.activityCode || "-"}</td>
          </tr>
        </tbody>
      </table>

      <table className="doc-table">
        <tbody>
          <tr>
            <td style={{ width: "180px", fontWeight: 700 }}>Sudah Terima Dari</td>
            <td>Bendahara BOS {school.name}</td>
          </tr>
          <tr>
            <td style={{ fontWeight: 700 }}>Uang Sejumlah</td>
            <td style={{ fontStyle: "italic", fontWeight: 600 }}>
              {doc.totals.amountWords || "-"}
            </td>
          </tr>
          <tr>
            <td style={{ fontWeight: 700 }}>Untuk Pembayaran</td>
            <td>{d.usage}</td>
          </tr>
        </tbody>
      </table>

      <div
        style={{
          display: "inline-block",
          marginTop: "8px",
          padding: "8px 18px",
          border: "2px solid #111827",
          fontSize: "13pt",
          fontWeight: 700,
          background: "#f9fafb",
        }}
      >
        {formatKuitansiAmount(d.amount)}
      </div>

      <div className="sig-block">
        <div style={{ textAlign: "right", marginBottom: "12px" }}>
          {formatDateID(doc.date, school.timezone)}
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: "16px",
            textAlign: "center",
          }}
        >
          <div>
            <div>Setuju Dibayar,</div>
            <div>{headLabel}</div>
            <div className="sig-space" />
            <div style={{ fontWeight: 700, textDecoration: "underline" }}>
              {school.headName || "..........................."}
            </div>
          </div>
          <div>
            <div>Lunas Dibayar,</div>
            <div>Bendahara BOS</div>
            <div className="sig-space" />
            <div style={{ fontWeight: 700, textDecoration: "underline" }}>
              {school.treasurerName || "..........................."}
            </div>
          </div>
          <div>
            <div>Yang Menerima,</div>
            <div>{d.vendorName}</div>
            <div className="sig-space" />
            <div style={{ fontWeight: 700, textDecoration: "underline" }}>
              {d.vendorPic || "..........................."}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
