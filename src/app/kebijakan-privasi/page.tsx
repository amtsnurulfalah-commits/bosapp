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
  title: "Kebijakan Privasi (Privacy Policy)",
  description:
    "Kebijakan privasi mengenai pengumpulan, penggunaan, penyimpanan, dan perlindungan data pribadi pada platform BOSAPP.",
};

export default async function KebijakanPrivasiPage({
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
      id: "komitmen-privasi",
      number: "1",
      title: "Komitmen Pelindungan Data Pribadi",
      paragraphs: [
        `Pengelola ${name} menghormati privasi setiap pengguna serta satuan pendidikan yang mempercayakan administrasi dokumen SPJ pada layanan kami. Kebijakan Privasi ini menjelaskan secara transparan bagaimana kami mengumpulkan, menggunakan, menyimpan, melindungi, dan memusnahkan data sesuai dengan prinsip-prinsip Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP) di Indonesia.`,
      ],
    },
    {
      id: "data-dikumpulkan",
      number: "2",
      title: "Jenis Data yang Kami Kumpulkan",
      paragraphs: [
        `Kami hanya mengumpulkan data yang benar-benar diperlukan untuk menyediakan, mengamankan, dan meningkatkan layanan ${name}, yang mencakup kategori berikut:`,
      ],
      bullets: [
        `Data Identitas Akun: nama lengkap, alamat email Google, foto profil Google (apabila tersedia), serta peran keanggotaan (school_admin, school_staff, atau super_admin).`,
        `Data Satuan Pendidikan: nama sekolah/madrasah, jenjang, NPSN, alamat, logo KOP surat, pejabat penandatangan, serta format penomoran dokumen.`,
        `Data Dokumen SPJ & Penyedia: informasi dokumen pengadaan yang diinput secara sukarela oleh pengguna sekolah, termasuk rincian barang/jasa dan data rekanan/penyedia.`,
        `Data Transaksi & Langganan: riwayat pengajuan pembayaran paket, topup saldo, pembelian kuota add-on, bukti transfer yang diunggah, serta nomor invoice.`,
        `Data Teknis & Log Operasional: cap waktu sesi autentikasi, log pengiriman email dokumen, serta catatan audit penyesuaian manual platform.`,
      ],
    },
    {
      id: "tujuan-pemrosesan",
      number: "3",
      title: "Tujuan Penggunaan Data",
      paragraphs: [
        `Seluruh data yang dikumpulkan diproses secara sah, terbatas, dan transparan semata-mata untuk:`,
      ],
      bullets: [
        `Mengautentikasi pengguna secara aman dan menegakkan isolasi akses berbasis peran pada masing-masing satuan pendidikan.`,
        `Menyusun, menyimpan, menampilkan pratinjau cetak F4/Folio, serta mengirimkan dokumen SPJ melalui email atas perintah langsung pengguna.`,
        `Memverifikasi pembayaran langganan, mengelola kuota kirim email, menerbitkan invoice PDF, dan memberikan dukungan teknis.`,
        `Mencegah penyalahgunaan sistem, mendeteksi aktivitas mencurigakan, serta memenuhi kewajiban hukum yang sah apabila dipersyaratkan oleh peraturan perundang-undangan.`,
      ],
    },
    {
      id: "pembagian-data",
      number: "4",
      title: "Pembagian Data kepada Pihak Ketiga",
      paragraphs: [
        `${name} tidak pernah menjual, menyewakan, atau memperdagangkan data pribadi pengguna maupun data dokumen sekolah kepada pihak ketiga mana pun untuk kepentingan iklan atau pemasaran.`,
        `Data hanya dapat diproses oleh penyedia infrastruktur teknis tepercaya (seperti layanan basis data cloud, penyimpanan berkas objek, layanan autentikasi Google OAuth, dan layanan pengirim email transaksional) secara terbatas semata-mata untuk menjalankan fungsi inti aplikasi dengan standar keamanan yang setara.`,
      ],
    },
    {
      id: "retensi-penghapusan",
      number: "5",
      title: "Masa Simpan (Retensi) & Penghapusan Data",
      paragraphs: [
        `Data profil sekolah dan arsip dokumen SPJ disimpan selama akun satuan pendidikan aktif atau berada dalam masa retensi pasca-langganan agar sekolah tetap dapat meninjau arsipnya (termasuk dalam mode hanya-baca saat langganan berakhir).`,
        `Admin Sekolah dapat menghapus dokumen tertentu secara mandiri melalui aplikasi. Apabila satuan pendidikan menghendaki penghapusan penuh akun tenant beserta seluruh data terkait secara permanen, Admin Sekolah resmi dapat mengajukan permohonan tertulis melalui email dukungan resmi yang tercantum di bawah.`,
      ],
    },
    {
      id: "hak-subjek-data",
      number: "6",
      title: "Hak Pengguna sebagai Subjek Data",
      paragraphs: [
        `Sesuai ketentuan UU PDP, setiap pengguna dan perwakilan sah satuan pendidikan berhak untuk:`,
      ],
      bullets: [
        `Memperoleh kejelasan mengenai identitas pengelola, dasar kepentingan hukum, dan tujuan pemrosesan data pribadi.`,
        `Mengakses, memperbarui, dan memperbaiki ketidakakuratan data profil sekolah maupun anggota tim secara langsung di dalam aplikasi.`,
        `Meminta penghentian pemrosesan, pencabutan persetujuan, atau penghapusan data pribadi sesuai ketentuan hukum dan kewajiban arsip perpajakan/pembayaran yang berlaku.`,
      ],
    },
    {
      id: "cookie-sesi",
      number: "7",
      title: "Cookie & Penyimpanan Lokal Browser",
      paragraphs: [
        `${name} menggunakan cookie autentikasi yang aman (HttpOnly) untuk menjaga sesi masuk pengguna secara sah, serta penyimpanan lokal browser (localStorage) semata-mata untuk menyimpan preferensi antarmuka seperti kondisi ciut/lebar sidebar. Kami tidak menggunakan cookie pelacakan iklan lintas situs.`,
      ],
    },
  ];

  return (
    <LegalPageShell
      activeHref="/kebijakan-privasi"
      badge="Privacy Policy"
      title={`Kebijakan Privasi ${name}`}
      subtitle={`Penjelasan transparan mengenai cara ${name} mengumpulkan, memproses, menyimpan, dan melindungi data pribadi pengguna serta informasi satuan pendidikan sesuai standar UU PDP.`}
      effectiveDate="17 Desember 2026"
      sections={sections}
      platform={platform}
      safeFrom={safeFrom}
    />
  );
}
