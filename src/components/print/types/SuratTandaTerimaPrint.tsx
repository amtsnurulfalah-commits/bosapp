import React from "react";
import type { DocumentRecord } from "@/lib/documents/queries";
import { formatDateID } from "@/lib/format/date";
import { formatRupiah } from "@/lib/format/idr";
import { KopHeader, type PrintSchoolProfile } from "../KopHeader";

export function SuratTandaTerimaPrint({
  doc,
  school,
}: {
  doc: DocumentRecord;
  school: PrintSchoolProfile;
}) {
  if (doc.data.type !== "SuratTandaTerima") return null;
  const d = doc.data;
  const headLabel =
    school.institutionType === "madrasah" ? "Kepala Madrasah" : "Kepala Sekolah";

  const totalPph21 = d.items.reduce((sum, it) => sum + it.pph21, 0);
  const totalReceived = d.items.reduce((sum, it) => sum + it.received, 0);

  return (
    <article className="print-area doc-SuratTandaTerima">
      <KopHeader school={school} />

      <div className="doc-title">DAFTAR TANDA TERIMA</div>
      <div className="doc-number">
        Nomor: {doc.documentNumber} &middot; Kegiatan: {d.activityName} ({d.activityMonth})
      </div>

      <table className="doc-table">
        <thead>
          <tr>
            <th style={{ width: "36px" }}>No</th>
            <th>Nama Penerima</th>
            <th>Jabatan</th>
            <th>Rincian Penerimaan</th>
            <th style={{ width: "100px" }}>PPh 21</th>
            <th style={{ width: "115px" }}>Diterima</th>
            <th style={{ width: "160px" }}>Tanda Tangan</th>
          </tr>
        </thead>
        <tbody>
          {d.items.map((item, idx) => (
            <tr key={idx}>
              <td style={{ textAlign: "center" }}>{idx + 1}</td>
              <td>{item.name}</td>
              <td>{item.position}</td>
              <td>{item.detail || "-"}</td>
              <td style={{ textAlign: "right" }}>
                {formatRupiah(item.pph21, { withSpace: true })}
              </td>
              <td style={{ textAlign: "right" }}>
                {formatRupiah(item.received, { withSpace: true })}
              </td>
              <td
                style={{
                  textAlign: idx % 2 === 0 ? "left" : "right",
                  padding: "10px 10px",
                }}
              >
                {idx + 1}. ..............
              </td>
            </tr>
          ))}
          <tr>
            <td colSpan={4} style={{ textAlign: "right", fontWeight: 700 }}>
              Jumlah Total
            </td>
            <td style={{ textAlign: "right", fontWeight: 700 }}>
              {formatRupiah(totalPph21, { withSpace: true })}
            </td>
            <td style={{ textAlign: "right", fontWeight: 700 }}>
              {formatRupiah(totalReceived, { withSpace: true })}
            </td>
            <td />
          </tr>
        </tbody>
      </table>

      <div className="sig-block">
        <div style={{ textAlign: "right", marginBottom: "10px" }}>
          {formatDateID(doc.date, school.timezone)}
        </div>
        <div className="sig-grid-2">
          <div>
            <div>Mengetahui,</div>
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
        </div>
      </div>
    </article>
  );
}
