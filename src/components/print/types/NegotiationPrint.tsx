import React from "react";
import type { DocumentRecord } from "@/lib/documents/queries";
import { formatDateID } from "@/lib/format/date";
import { formatRupiah } from "@/lib/format/idr";
import { KopHeader, type PrintSchoolProfile } from "../KopHeader";

export function NegotiationPrint({
  doc,
  school,
}: {
  doc: DocumentRecord;
  school: PrintSchoolProfile;
}) {
  const headLabel =
    school.institutionType === "madrasah" ? "Kepala Madrasah" : "Kepala Sekolah";

  if (doc.data.type === "SuratPermintaanPenurunanHarga") {
    const d = doc.data;
    return (
      <article className="print-area doc-SuratPermintaanPenurunanHarga">
        <KopHeader school={school} />
        <div className="doc-title">SURAT PERMINTAAN PENURUNAN HARGA</div>
        <div className="doc-number">Nomor: {doc.documentNumber}</div>

        <p className="letter-body">
          Kepada Yth. <strong>{d.supplierName}</strong>
          {d.supplierAddress ? ` di ${d.supplierAddress}` : ""}.
        </p>
        <p className="letter-body">
          Menanggapi penawaran harga yang telah Bapak/Ibu sampaikan, kami mohon
          kesediaan untuk melakukan penyesuaian/penurunan harga sesuai rincian
          tawaran kami sebagai berikut:
        </p>

        <table className="doc-table">
          <thead>
            <tr>
              <th style={{ width: "34px" }}>No</th>
              <th>Nama Barang / Jasa</th>
              <th style={{ width: "56px" }}>Vol</th>
              <th style={{ width: "110px" }}>Harga Penawaran</th>
              <th style={{ width: "110px" }}>Harga Tawaran</th>
              <th style={{ width: "120px" }}>Jumlah Tawaran</th>
            </tr>
          </thead>
          <tbody>
            {d.items.map((item, idx) => (
              <tr key={idx}>
                <td style={{ textAlign: "center" }}>{idx + 1}</td>
                <td>
                  {item.name}
                  {item.spec ? ` (${item.spec})` : ""}
                </td>
                <td style={{ textAlign: "center" }}>
                  {item.qty} {item.unit}
                </td>
                <td style={{ textAlign: "right" }}>
                  {formatRupiah(item.unitPrice, { withSpace: true })}
                </td>
                <td style={{ textAlign: "right" }}>
                  {formatRupiah(item.requestedPrice, { withSpace: true })}
                </td>
                <td style={{ textAlign: "right" }}>
                  {formatRupiah(item.qty * item.requestedPrice, { withSpace: true })}
                </td>
              </tr>
            ))}
            <tr>
              <td colSpan={5} style={{ textAlign: "right", fontWeight: 700 }}>
                Total Tawaran
              </td>
              <td style={{ textAlign: "right", fontWeight: 700 }}>
                {formatRupiah(doc.totals.grandTotal, { withSpace: true })}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="sig-block" style={{ display: "flex", justifyContent: "flex-end" }}>
          <div style={{ width: "240px", textAlign: "center" }}>
            <div>{formatDateID(doc.date, school.timezone)}</div>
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

  if (doc.data.type === "BeritaAcaraKlarifikasiNegosiasiHarga") {
    const d = doc.data;
    return (
      <article className="print-area doc-BeritaAcaraKlarifikasiNegosiasiHarga">
        <KopHeader school={school} />
        <div className="doc-title">
          BERITA ACARA KLARIFIKASI DAN NEGOSIASI HARGA
        </div>
        <div className="doc-number">Nomor: {doc.documentNumber}</div>

        <p className="letter-body">
          Pada tanggal <strong>{formatDateID(doc.date, school.timezone)}</strong>,
          telah dilaksanakan klarifikasi dan negosiasi harga antara{" "}
          <strong>{school.name}</strong> (Pihak Pertama) dan{" "}
          <strong>{d.supplierName}</strong> (Pihak Kedua) dengan hasil kesepakatan
          harga final sebagai berikut:
        </p>

        <table className="doc-table">
          <thead>
            <tr>
              <th style={{ width: "34px" }}>No</th>
              <th>Nama Barang / Jasa</th>
              <th style={{ width: "60px" }}>Vol</th>
              <th style={{ width: "110px" }}>Harga Awal</th>
              <th style={{ width: "110px" }}>Harga Final</th>
              <th style={{ width: "120px" }}>Subtotal Final</th>
            </tr>
          </thead>
          <tbody>
            {d.items.map((item, idx) => (
              <tr key={idx}>
                <td style={{ textAlign: "center" }}>{idx + 1}</td>
                <td>
                  {item.name}
                  {item.spec ? ` (${item.spec})` : ""}
                </td>
                <td style={{ textAlign: "center" }}>
                  {item.qty} {item.unit}
                </td>
                <td style={{ textAlign: "right" }}>
                  {formatRupiah(item.initialPrice, { withSpace: true })}
                </td>
                <td style={{ textAlign: "right" }}>
                  {formatRupiah(item.finalPrice, { withSpace: true })}
                </td>
                <td style={{ textAlign: "right" }}>
                  {formatRupiah(item.qty * item.finalPrice, { withSpace: true })}
                </td>
              </tr>
            ))}
            <tr>
              <td colSpan={5} style={{ textAlign: "right", fontWeight: 700 }}>
                Total Kesepakatan
              </td>
              <td style={{ textAlign: "right", fontWeight: 700 }}>
                {formatRupiah(doc.totals.grandTotal, { withSpace: true })}
              </td>
            </tr>
          </tbody>
        </table>

        {doc.totals.amountWords && (
          <p className="letter-body">
            Terbilang: <em>{doc.totals.amountWords}</em>.
          </p>
        )}

        <div className="sig-block">
          <div className="sig-grid-2">
            <div>
              <div>Pihak Kedua,</div>
              <div>{d.supplierName}</div>
              <div className="sig-space" />
              <div style={{ fontWeight: 700, textDecoration: "underline" }}>
                {d.supplierPic || "..........................."}
              </div>
            </div>
            <div>
              <div>Pihak Pertama,</div>
              <div>{headLabel}</div>
              <div className="sig-space" />
              <div style={{ fontWeight: 700, textDecoration: "underline" }}>
                {school.headName || "..........................."}
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  }

  if (doc.data.type === "SuratPersetujuanPemesanan") {
    const d = doc.data;
    return (
      <article className="print-area doc-SuratPersetujuanPemesanan">
        <KopHeader school={school} />
        <div className="doc-title">SURAT PERSETUJUAN PEMESANAN</div>
        <div className="doc-number">Nomor: {doc.documentNumber}</div>

        <p className="letter-body">
          Kepada Yth. <strong>{d.supplierName}</strong>
          {d.supplierAddress ? ` di ${d.supplierAddress}` : ""}.
        </p>
        <p className="letter-body">
          Dengan ini kami menyatakan menyetujui pemesanan pengadaan barang/jasa
          sesuai harga yang telah disepakati dengan rincian sebagai berikut:
        </p>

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
                Total Persetujuan
              </td>
              <td style={{ textAlign: "right", fontWeight: 700 }}>
                {formatRupiah(doc.totals.grandTotal, { withSpace: true })}
              </td>
            </tr>
          </tbody>
        </table>

        {d.deliveryDeadline && (
          <p className="letter-body">
            Batas waktu pengiriman barang:{" "}
            <strong>{formatDateID(d.deliveryDeadline, school.timezone)}</strong>.
          </p>
        )}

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

  return null;
}
