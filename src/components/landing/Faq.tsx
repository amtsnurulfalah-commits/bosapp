export interface FaqProps {
  trialDays?: number;
  trialPrintLimit?: number;
}

export function Faq({ trialDays = 7, trialPrintLimit = 3 }: FaqProps) {
  const faqs = [
    {
      q: "Bagaimana cara mencoba BOSAPP secara gratis?",
      a: `Klik tombol Daftar, masuk dengan akun Google Anda, dan lengkapi profil sekolah atau madrasah. Masa coba gratis ${trialDays} hari (maksimal ${trialPrintLimit} kali cetak dokumen tunggal) langsung aktif otomatis.`,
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

  return (
    <section id="faq" className="scroll-mt-20 py-14 sm:py-16 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900">
            Pertanyaan yang Sering Diajukan (FAQ)
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((item) => (
            <details
              key={item.q}
              className="group bg-white border border-neutral-200/90 hover:border-neutral-300 rounded-2xl shadow-sm transition-colors"
            >
              <summary className="cursor-pointer font-semibold text-sm text-neutral-900 list-none [&::-webkit-details-marker]:hidden flex items-center justify-between gap-4 p-5 min-h-[56px] rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <span>{item.q}</span>
                <span
                  aria-hidden="true"
                  className="text-primary text-lg leading-none font-bold shrink-0 group-open:rotate-45 transition-transform"
                >
                  +
                </span>
              </summary>
              <p className="px-5 pb-5 text-sm text-neutral-600 leading-relaxed">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
