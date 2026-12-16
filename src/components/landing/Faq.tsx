import React from "react";

const FAQS = [
  {
    q: "Bagaimana cara mencoba BOSAPP secara gratis?",
    a: "Klik tombol Daftar, masuk dengan akun Google Anda, dan lengkapi profil sekolah atau madrasah. Masa coba gratis 7 hari (maksimal 3 kali cetak dokumen tunggal) langsung aktif otomatis.",
  },
  {
    q: "Apakah data dokumen sekolah saya aman dari sekolah lain maupun pengelola?",
    a: "Ya. Seluruh dokumen diisolasi per tenant melalui PostgreSQL Row Level Security (RLS), dan area Super Admin secara teknis tidak memiliki akses baca terhadap tabel dokumen sekolah.",
  },
  {
    q: "Bagaimana proses pembayaran paket berbayar?",
    a: "Pembayaran dilakukan melalui Transfer Bank atau QRIS pada menu Langgananku, dilengkapi kode unik 3–4 digit dan verifikasi manual oleh Super Admin. Anda juga dapat memanfaatkan Saldo Topup dan akumulasi Saldo Kode Unik.",
  },
  {
    q: "Apa yang terjadi bila masa trial atau langganan berakhir?",
    a: "Seluruh data Anda tetap aman. Admin Sekolah tetap dapat membuka dan melihat dokumen dalam mode hanya-baca serta mengaktifkan kembali paket melalui menu Langgananku.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="py-16 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900">
            Pertanyaan yang Sering Diajukan (FAQ)
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item) => (
            <details
              key={item.q}
              className="group bg-white border border-neutral-200/90 rounded-2xl p-5 shadow-sm"
            >
              <summary className="cursor-pointer font-semibold text-sm text-neutral-900 list-none flex items-center justify-between gap-4">
                <span>{item.q}</span>
                <span className="text-primary font-bold group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm text-neutral-600 leading-relaxed">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
