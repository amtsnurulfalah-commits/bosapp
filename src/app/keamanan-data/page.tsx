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
  title: "Keamanan Data (Data Safety)",
  description:
    "Arsitektur keamanan data, isolasi multi-tenant, kebijakan zero-access Super Admin, dan perlindungan dokumen SPJ pada platform BOSAPP.",
};

export default async function KeamananDataPage({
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
      id: "arsitektur-isolasi",
      number: "1",
      title: "Isolasi Multi-Tenant Berbasis Row Level Security (RLS)",
      paragraphs: [
        `Keamanan dokumen keuangan dan pertanggungjawaban sekolah merupakan prioritas utama dalam desain arsitektur ${name}. Setiap satuan pendidikan memiliki identitas tenant unik (school_id) yang dilindungi secara ketat di tingkat basis data PostgreSQL melalui kebijakan Row Level Security (RLS).`,
        `Setiap permintaan pembacaan, penambahan, pembaruan, maupun penghapusan data di area tenant dijalankan di dalam konteks transaksi terautentikasi yang memverifikasi keanggotaan pengguna secara langsung di lapisan basis data, sehingga satu sekolah secara teknis tidak dapat melihat atau memodifikasi data milik sekolah lain.`,
      ],
    },
    {
      id: "zero-access-superadmin",
      number: "2",
      title: "Kebijakan Zero-Access Super Admin terhadap Dokumen Sekolah",
      paragraphs: [
        `${name} menerapkan pemisahan tegas antara jalur data platform (platform plane) dan jalur data dokumen satuan pendidikan (tenant plane). Pengelola platform (Super Admin) dirancang hanya untuk mengelola katalog paket, verifikasi pembayaran, status aktivasi tenant, serta pengaturan global.`,
        `Panel Super Admin tidak memiliki antarmuka maupun izin query untuk membaca, mengunduh, atau menyunting isi tabel dokumen SPJ milik sekolah. Prinsip hak akses minimum (least privilege) ini menjaga kerahasiaan administrasi keuangan setiap satuan pendidikan.`,
      ],
    },
    {
      id: "autentikasi-sesi",
      number: "3",
      title: "Autentikasi Modern & Manajemen Sesi Berbatas Waktu",
      paragraphs: [
        `Untuk meminimalkan risiko kebocoran kata sandi, ${name} menggunakan autentikasi OAuth 2.0 melalui Google yang dikelola dengan pustaka Better Auth dan cookie sesi aman.`,
      ],
      bullets: [
        `Setiap sesi memiliki batas waktu aktif yang terpantau secara real-time melalui indikator sisa sesi pada menu profil pengguna.`,
        `Saat sesi habis atau akun staf dinonaktifkan oleh Admin Sekolah, akses segera dihentikan dan pengguna dialihkan ke halaman masuk secara otomatis.`,
        `Kontrol akses berbasis peran (RBAC) memisahkan wewenang Admin Sekolah (pengaturan profil, manajemen pengguna, langganan, hapus dokumen) dan Staf Sekolah (penyusunan & cetak dokumen).`,
      ],
    },
    {
      id: "keamanan-transmisi-berkas",
      number: "4",
      title: "Perlindungan Transmisi, Unggahan Berkas, & Integritas Data",
      paragraphs: [
        `Seluruh pertukaran data antara browser pengguna dan server ${name} dilindungi dengan enkripsi transportasi HTTPS/TLS guna mencegah penyadapan di jaringan publik.`,
      ],
      bullets: [
        `Setiap berkas gambar yang diunggah (logo KOP sekolah, logo platform, QRIS, maupun bukti pembayaran) melalui validasi tipe konten dan ukuran berkas sebelum disimpan ke penyimpanan objek terpisah.`,
        `Penomoran dokumen SPJ diterbitkan secara atomik dan permanen di sisi server saat dokumen disimpan untuk mencegah duplikasi nomor antar pengguna sekolah.`,
        `Validasi skema input dilakukan secara ketat di sisi server sebelum data diproses atau ditulis ke basis data.`,
      ],
    },
    {
      id: "audit-keandalan",
      number: "5",
      title: "Jejak Audit, Pencadangan, & Pemulihan",
      paragraphs: [
        `Aktivitas sensitif di sisi platform—seperti verifikasi pembayaran, mutasi saldo tenant, dan penyesuaian manual oleh Super Admin—dicatat dalam tabel log audit yang dapat ditelusuri untuk menjamin akuntabilitas.`,
        `Basis data dikelola pada infrastruktur cloud modern yang mendukung mekanisme pencadangan berkala (automated backup) sehingga risiko kehilangan data akibat gangguan perangkat keras dapat ditekan seminimal mungkin.`,
      ],
    },
    {
      id: "pelaporan-insiden",
      number: "6",
      title: "Tanggung Jawab Bersama & Pelaporan Insiden Keamanan",
      paragraphs: [
        `Keamanan data merupakan tanggung jawab bersama. Kami mengimbau setiap Admin dan Staf Sekolah untuk selalu mengaktifkan verifikasi 2 langkah (2FA) pada akun Google masing-masing, keluar dari aplikasi (logout) setelah menggunakan komputer bersama, serta menonaktifkan akun staf yang sudah tidak bertugas.`,
        `Apabila Anda menemukan potensi celah keamanan atau mencurigai adanya akses tidak sah pada akun satuan pendidikan Anda, segera laporkan kepada tim kami melalui email dukungan resmi di bawah agar dapat segera ditindaklanjuti.`,
      ],
    },
  ];

  return (
    <LegalPageShell
      activeHref="/keamanan-data"
      badge="Data Safety"
      title={`Keamanan Data ${name}`}
      subtitle={`Penjelasan menyeluruh mengenai arsitektur isolasi multi-tenant, kebijakan zero-access Super Admin, perlindungan sesi, dan komitmen kami dalam menjaga integritas dokumen SPJ satuan pendidikan.`}
      effectiveDate="17 Desember 2026"
      sections={sections}
      platform={platform}
      safeFrom={safeFrom}
    />
  );
}
