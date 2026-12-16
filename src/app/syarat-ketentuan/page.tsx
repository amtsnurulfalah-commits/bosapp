import type { Metadata } from "next";
import {
  LegalPageShell,
  type LegalSection,
} from "@/components/legal/LegalPageShell";
import {
  getLegalPlatformContext,
  sanitizeInternalFrom,
} from "@/lib/legal-platform";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan (Term of Service)",
  description:
    "Syarat dan ketentuan penggunaan platform SaaS pengelolaan dokumen SPJ pengadaan dana BOS.",
};

export default async function SyaratKetentuanPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [platform, params] = await Promise.all([
    getLegalPlatformContext(),
    searchParams,
  ]);
  const safeFrom = sanitizeInternalFrom(params.from);
  const name = platform.platformName;

  const sections: LegalSection[] = [
    {
      id: "ruang-lingkup",
      number: "1",
      title: "Ruang Lingkup & Penerimaan Ketentuan",
      paragraphs: [
        `Syarat & Ketentuan ini mengatur akses dan penggunaan platform perangkat lunak berbasis cloud ${name}, yang dirancang khusus untuk membantu satuan pendidikan (sekolah dan madrasah) dalam menyusun, mengelola, mencetak, dan mengirimkan 10 (sepuluh) jenis dokumen Surat Pertanggungjawaban (SPJ) pengadaan barang dan jasa dana BOS secara terstruktur.`,
        `Dengan mendaftarkan satuan pendidikan, masuk menggunakan akun Google, atau memanfaatkan fitur apa pun di dalam ${name}, Anda menyatakan telah membaca, memahami, dan menyetujui untuk terikat secara hukum oleh seluruh ketentuan ini beserta Kebijakan Privasi dan Kebijakan Keamanan Data yang merupakan satu kesatuan tidak terpisahkan.`,
      ],
    },
    {
      id: "pendaftaran-akun",
      number: "2",
      title: "Pendaftaran Satuan Pendidikan & Akun Pengguna",
      paragraphs: [
        `Setiap satuan pendidikan yang terdaftar pada ${name} membentuk satu ruang kerja terisolasi (tenant) yang dikelola oleh minimal satu Admin Sekolah (school_admin) dan dapat mengundang Staf Sekolah (school_staff) sesuai batas slot akun pada paket langganan aktif.`,
      ],
      bullets: [
        `Autentikasi dilakukan melalui akun Google resmi. Pengguna bertanggung jawab penuh atas keamanan akun Google serta aktivitas yang terjadi selama sesi aktif berlangsung.`,
        `Admin Sekolah bertanggung jawab atas kebenaran profil satuan pendidikan, NPSN, KOP surat, format penomoran dokumen, serta pemberian dan pencabutan hak akses staf di lingkungan sekolahnya.`,
        `Satu satuan pendidikan hanya berhak memperoleh satu kali masa uji coba gratis (trial) sesuai kebijakan platform.`,
      ],
    },
    {
      id: "langganan-pembayaran",
      number: "3",
      title: "Masa Uji Coba, Langganan, Saldo, & Kuota Add-On",
      paragraphs: [
        `${name} menyediakan masa uji coba gratis dengan batasan fitur tertentu (termasuk kuota cetak tunggal terbatas serta pembatasan fitur cetak paket dan kirim email) sebelum satuan pendidikan beralih ke paket langganan berbayar.`,
        `Pembayaran paket langganan, topup saldo, dan pembelian kuota add-on kirim email dilakukan melalui metode pembayaran resmi yang tertera di halaman Langgananku (transfer bank dengan kode unik atau QRIS) dan diverifikasi oleh pengelola platform.`,
      ],
      bullets: [
        `Apabila masa trial atau paket langganan berakhir tanpa perpanjangan, akses tenant otomatis berubah menjadi mode hanya-baca (read-only) untuk menjaga keamanan arsip dokumen yang telah dibuat.`,
        `Pengelola platform berhak memperbarui harga katalog paket, biaya layanan, atau tarif kuota add-on sewaktu-waktu tanpa mengurangi masa aktif paket yang sudah dibayar dan berjalan.`,
        `Pembayaran yang telah diverifikasi dan diaktifkan pada umumnya tidak dapat dikembalikan (non-refundable), kecuali apabila terjadi kesalahan teknis penagihan ganda yang terbukti sah.`,
      ],
    },
    {
      id: "tanggung-jawab-pengguna",
      number: "4",
      title: "Kewajiban Pengguna & Penggunaan yang Dilarang",
      paragraphs: [
        `Seluruh isi dokumen SPJ, data penyedia/rekanan, nilai transaksi, tanda tangan, serta kepatuhan terhadap petunjuk teknis penggunaan dana BOS dari kementerian atau dinas terkait sepenuhnya menjadi tanggung jawab satuan pendidikan pengguna. ${name} berfungsi sebagai alat bantu administrasi dan bukan merupakan konsultan hukum, auditor keuangan, maupun penjamin keabsahan pengadaan.`,
      ],
      bullets: [
        `Dilarang menggunakan layanan untuk memalsukan dokumen, menyebarkan konten melanggar hukum, atau melanggar hak kekayaan intelektual pihak ketiga.`,
        `Dilarang mencoba menerobos isolasi antar tenant, melakukan pemindaian kerentanan tanpa izin tertulis, atau mengganggu ketersediaan layanan melalui permintaan otomatis berlebihan.`,
        `Pengelola platform berhak menangguhkan sementara (suspend) akun tenant apabila ditemukan indikasi pelanggaran serius terhadap ketentuan ini atau kewajiban hukum yang berlaku.`,
      ],
    },
    {
      id: "kekayaan-intelektual",
      number: "5",
      title: "Hak Kekayaan Intelektual & Kepemilikan Data",
      paragraphs: [
        `Seluruh kode sumber, desain antarmuka, struktur template cetak, merek dagang, dan elemen visual ${name} merupakan milik pengelola platform dan dilindungi oleh peraturan perundang-undangan hak cipta yang berlaku.`,
        `Sebaliknya, seluruh data profil sekolah, logo KOP, daftar penyedia, dan isi dokumen SPJ yang dibuat oleh satuan pendidikan tetap menjadi hak milik penuh satuan pendidikan yang bersangkutan.`,
      ],
    },
    {
      id: "pembatasan-tanggung-jawab",
      number: "6",
      title: "Ketersediaan Layanan & Pembatasan Tanggung Jawab",
      paragraphs: [
        `${name} berupaya menjaga ketersediaan dan keandalan sistem secara berkelanjutan. Namun demikian, layanan disediakan sebagaimana adanya (as is) dan pengelola tidak dapat menjamin layanan bebas gangguan 100% akibat pemeliharaan terjadwal, gangguan jaringan internet pengguna, atau kondisi kahar (force majeure).`,
        `Sejauh diizinkan oleh hukum Republik Indonesia, tanggung jawab maksimal pengelola platform atas segala klaim yang timbul dari penggunaan layanan dibatasi sebesar total biaya langganan yang telah dibayarkan oleh satuan pendidikan dalam 3 (tiga) bulan terakhir sebelum kejadian.`,
      ],
    },
    {
      id: "perubahan-hukum",
      number: "7",
      title: "Perubahan Ketentuan & Hukum yang Berlaku",
      paragraphs: [
        `Pengelola platform dapat memperbarui Syarat & Ketentuan ini sewaktu-waktu untuk menyesuaikan dengan perkembangan fitur maupun regulasi terbaru. Tanggal pembaruan akan dicantumkan di bagian atas halaman ini, dan penggunaan layanan secara berkelanjutan dianggap sebagai persetujuan atas perubahan tersebut.`,
        `Syarat & Ketentuan ini diatur dan ditafsirkan berdasarkan hukum Negara Kesatuan Republik Indonesia. Setiap perselisihan yang timbul akan diselesaikan terlebih dahulu secara musyawarah untuk mufakat.`,
      ],
    },
  ];

  return (
    <LegalPageShell
      activeHref="/syarat-ketentuan"
      badge="Term of Service"
      title={`Syarat & Ketentuan Penggunaan ${name}`}
      subtitle={`Ketentuan resmi yang mengatur hak, kewajiban, mekanisme langganan, dan tata cara penggunaan layanan ${name} bagi seluruh satuan pendidikan dan pengelola platform.`}
      effectiveDate="17 Desember 2026"
      sections={sections}
      platform={platform}
      safeFrom={safeFrom}
    />
  );
}
