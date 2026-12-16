import React from "react";
import type { DocumentRecord } from "@/lib/documents/queries";
import { formatDateID } from "@/lib/format/date";
import { formatRupiah } from "@/lib/format/idr";
import type { PrintSchoolProfile } from "../KopHeader";

export function VendorLetterPrint({
  doc,
  school,
}: {
  doc: DocumentRecord;
  school: PrintSchoolProfile;
}) {
  if (
    doc.data.type !== "SuratPenawaran" &&
    doc.data.type !== "SuratPenawaranHargaRevisi" &&
    doc.data.type !== "SuratTagihan"
  ) {
    return null;
  }

  const d = doc.data;
  const titleMap = {
    SuratPenawaran: "SURAT PENAWARAN HARGA",
    SuratPenawaranHargaRevisi: "SURAT PENAWARAN HARGA (REVISI)",
    SuratTagihan: "SURAT TAGIHAN / INVOICE",
  } as const;

  const introMap = {
    SuratPenawaran: `Menindaklanjuti surat pesanan dari ${school.name}, bersama ini kami mengajukan penawaran harga barang/jasa sebagai berikut:`,
    SuratPenawaranHargaRevisi: `Berdasarkan hasil klarifikasi dan negosiasi harga bersama ${school.name}, bersama ini kami sampaikan penawaran harga revisi final sebagai berikut:`,
    SuratTagihan: `Sehubungan dengan pengadaan barang/jasa yang telah disetujui oleh ${school.name}, bersama ini kami mengajukan tagihan pembayaran dengan rincian berikut:`,
  } as const;

  const footerNote =
    d.type === "SuratTagihan"
      ? "Pembayaran dilakukan secara tunai / transfer (Cash on Delivery) setelah barang diterima dengan baik."
      : "Harga penawaran di atas sudah termasuk biaya pengiriman dan berlaku sesuai ketentuan yang disepakati.";

  return (
    <article className={`print-area vendor-serif doc-${d.type}`}>
      {/* Kop Pemasok */}
      <div
        style={{
          borderBottom: "2px solid #111827",
          paddingBottom: "8px",
          marginBottom: "14px",
        }}
      >
        <div style={{ fontSize: "14pt", fontWeight: 700, textTransform: "uppercase" }}>
          {d.supplierName}
        </div>
        {d.supplierAddress && <div style={{ fontSize: "10pt" }}>{d.supplierAddress}</div>}
      </div>

      <div className="doc-title">{titleMap[d.type]}</div>
      <div className="doc-number">Nomor: {doc.documentNumber}</div>

      <p className="letter-body">
        Kepada Yth. Kepala / Bendahara BOS <strong>{school.name}</strong>
        {school.address ? ` di ${school.address}` : ""}.
      </p>
      <p className="letter-body">{introMap[d.type]}</p>

      <table className="doc-table">
        <thead>
          <tr>
            <th style={{ width: "36px" }}>No</th>
            <th>Nama Barang / Jasa</th>
            <th>Spesifikasi</th>
            <th style={{ width: "54px" }}>Vol</th>
            <th style={{ width: "68px" }}>Satuan</th>
            <th style={{ width: "110px" }}>Harga Satuan</th>
            <th style={{ width: "120px" }}>Jumlah</th>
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
              <td style={{ textAlign: "right" }}>
                {formatRupiah(item.unitPrice, { withSpace: true })}
              </td>
              <td style={{ textAlign: "right" }}>
                {formatRupiah(item.qty * item.unitPrice, { withSpace: true })}
              </td>
            </tr>
          ))}
          <tr>
            <td colSpan={6} style={{ textAlign: "right", fontWeight: 700 }}>
              Total Keseluruhan
            </td>
            <td style={{ textAlign: "right", fontWeight: 700 }}>
              {formatRupiah(doc.totals.grandTotal, { withSpace: true })}
            </td>
          </tr>
        </tbody>
      </table>

      <p className="letter-body">{footerNote}</p>

      <div className="sig-block" style={{ display: "flex", justifyContent: "flex-end" }}>
        <div style={{ width: "240px", textAlign: "center" }}>
          <div>{formatDateID(doc.date, school.timezone)}</div>
          <div>Hormat kami,</div>
          <div>{d.supplierName}</div>
          <div className="sig-space" />
          <div style={{ fontWeight: 700, textDecoration: "underline" }}>
            {d.supplierPic || "..........................."}
          </div>
        </div>
      </div>
    </article>
  );
}
