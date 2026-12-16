import React from "react";
import type { DocumentRecord } from "@/lib/documents/queries";
import { formatDateID } from "@/lib/format/date";
import { KopHeader, type PrintSchoolProfile } from "../KopHeader";

export function HandoverPrint({
  doc,
  school,
}: {
  doc: DocumentRecord;
  school: PrintSchoolProfile;
}) {
  if (doc.data.type !== "BeritaAcaraSerahTerima") return null;
  const d = doc.data;
  const headLabel =
    school.institutionType === "madrasah" ? "Kepala Madrasah" : "Kepala Sekolah";

  const allGood = d.items.every((it) => it.condition === "Baik");
  const conclusion = allGood
    ? "Seluruh barang/jasa telah diterima dalam keadaan BAIK dan lengkap sesuai pesanan."
    : "Sebagian barang/jasa memerlukan perhatian karena terdapat kondisi Rusak atau Kurang sebagaimana tercatat pada tabel di atas.";

  return (
    <article className="print-area doc-BeritaAcaraSerahTerima">
      <KopHeader school={school} />

      <div className="doc-title">BERITA ACARA SERAH TERIMA BARANG</div>
      <div className="doc-number">Nomor: {doc.documentNumber}</div>

      <p className="letter-body">
        Pada tanggal <strong>{formatDateID(doc.date, school.timezone)}</strong>,
        kami yang bertanda tangan di bawah ini:
      </p>
      <ol style={{ margin: "6px 0 10px 20px", padding: 0 }}>
        <li>
          <strong>{d.supplierPic || "-"}</strong>, mewakili{" "}
          <strong>{d.supplierName}</strong>, selanjutnya disebut{" "}
          <strong>Pihak Pertama</strong> (Yang Menyerahkan).
        </li>
        <li>
          <strong>{school.treasurerName || "-"}</strong>, Bendahara BOS{" "}
          <strong>{school.name}</strong>, selanjutnya disebut{" "}
          <strong>Pihak Kedua</strong> (Yang Menerima).
        </li>
      </ol>

      <p className="letter-body">
        Pihak Pertama telah menyerahkan kepada Pihak Kedua barang/jasa dengan
        rincian dan kondisi sebagai berikut:
      </p>

      <table className="doc-table">
        <thead>
          <tr>
            <th style={{ width: "36px" }}>No</th>
            <th>Nama Barang / Jasa</th>
            <th>Spesifikasi</th>
            <th style={{ width: "60px" }}>Vol</th>
            <th style={{ width: "70px" }}>Satuan</th>
            <th style={{ width: "90px" }}>Kondisi</th>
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
              <td style={{ textAlign: "center", fontWeight: 600 }}>{item.condition}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="letter-body">
        <strong>Kesimpulan:</strong> {conclusion}
      </p>
      {d.note && <p className="letter-body">Catatan: {d.note}</p>}

      <div className="sig-block">
        <div className="sig-grid-2">
          <div>
            <div>Pihak Pertama (Yang Menyerahkan),</div>
            <div>{d.supplierName}</div>
            <div className="sig-space" />
            <div style={{ fontWeight: 700, textDecoration: "underline" }}>
              {d.supplierPic || "..........................."}
            </div>
          </div>
          <div>
            <div>Pihak Kedua (Yang Menerima),</div>
            <div>Bendahara BOS</div>
            <div className="sig-space" />
            <div style={{ fontWeight: 700, textDecoration: "underline" }}>
              {school.treasurerName || "..........................."}
            </div>
          </div>
        </div>
        <div style={{ textAlign: "center", marginTop: "20px" }}>
          <div>Mengetahui,</div>
          <div>{headLabel}</div>
          <div className="sig-space" />
          <div style={{ fontWeight: 700, textDecoration: "underline" }}>
            {school.headName || "..........................."}
          </div>
        </div>
      </div>
    </article>
  );
}
