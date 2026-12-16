import React from "react";
import type { DocumentRecord } from "@/lib/documents/queries";
import { formatDateID } from "@/lib/format/date";
import { KopHeader, type PrintSchoolProfile } from "../KopHeader";

export function SuratPesananPrint({
  doc,
  school,
}: {
  doc: DocumentRecord;
  school: PrintSchoolProfile;
}) {
  if (doc.data.type !== "SuratPesanan") return null;
  const d = doc.data;
  const headLabel =
    school.institutionType === "madrasah" ? "Kepala Madrasah" : "Kepala Sekolah";

  return (
    <article className="print-area doc-SuratPesanan">
      <KopHeader school={school} />

      <div className="doc-title">SURAT PESANAN</div>
      <div className="doc-number">Nomor: {doc.documentNumber}</div>

      <p className="letter-body">
        Kepada Yth. <strong>{d.supplierName}</strong>
        {d.supplierAddress ? ` di ${d.supplierAddress}` : ""}.
      </p>
      <p className="letter-body">
        Dengan hormat, bersama ini kami mengajukan pesanan pengadaan barang/jasa
        untuk kebutuhan operasional {school.name} dengan rincian sebagai berikut:
      </p>

      <table className="doc-table">
        <thead>
          <tr>
            <th style={{ width: "36px" }}>No</th>
            <th>Nama Barang / Jasa</th>
            <th>Spesifikasi</th>
            <th style={{ width: "64px" }}>Vol</th>
            <th style={{ width: "80px" }}>Satuan</th>
          </tr>
        </thead>
        <tbody>
          {d.items.map((item, idx) => (
            <tr key={idx}>
              <td style={{ textAlign: "center" }}>{idx + 1}</td>
              <td>{item.name}</td>
              <td>{item.spec || "-"}</td>
              <td style={{ textAlign: "center" }}>{item.qty}</td>
              <td style={{ textAlign: "center" }}>{item.unit}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {d.deliveryDeadline && (
        <p className="letter-body">
          Batas waktu pengiriman yang diharapkan:{" "}
          <strong>{formatDateID(d.deliveryDeadline, school.timezone)}</strong>.
        </p>
      )}
      {d.note && (
        <p className="letter-body">
          Catatan tambahan: {d.note}
        </p>
      )}

      <p className="letter-body">
        Demikian surat pesanan ini kami sampaikan, atas perhatian dan kerja samanya
        kami ucapkan terima kasih.
      </p>

      <div className="sig-block">
        <div style={{ textAlign: "right", marginBottom: "12px" }}>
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
            <div>&nbsp;</div>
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
