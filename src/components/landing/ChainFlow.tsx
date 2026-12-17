const MAIN_STEPS = [
  { code: "SPn", title: "Surat Pesanan (PO)", desc: "Daftar barang & volume tanpa harga" },
  { code: "SP", title: "Surat Penawaran", desc: "Harga penawaran awal pemasok" },
  {
    code: "NEGO",
    title: "Cabang Negosiasi (Opsional)",
    desc: "Permintaan Penurunan Harga → BAKNH → Penawaran Revisi",
    optional: true,
  },
  { code: "SPP", title: "Surat Persetujuan", desc: "Otomatis memakai harga revisi bila ada negosiasi" },
  { code: "ST", title: "Surat Tagihan", desc: "PO diturunkan otomatis dari rantai Persetujuan" },
  { code: "BA", title: "BA Serah Terima", desc: "Verifikasi kondisi barang (Baik/Rusak/Kurang)" },
  { code: "KW", title: "Kuitansi", desc: "Jumlah, PIC, dan tanggal terisi otomatis + terbilang" },
  { code: "STT", title: "Surat Tanda Terima", desc: "Total Diterima tervalidasi sama dengan Kuitansi" },
];

export function ChainFlow() {
  return (
    <section id="alur" className="scroll-mt-20 py-14 sm:py-16 px-4">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900">
            Alur Rantai Pengadaan Terhubung Otomatis
          </h2>
          <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
            Input data barang cukup sekali di awal. Setiap dokumen berikutnya
            menyalin dan mengunci data sumber secara konsisten hingga siap Cetak
            Paket satu rantai.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MAIN_STEPS.map((step, i) => (
            <div
              key={step.code}
              className={`rounded-2xl p-5 border transition-colors ${
                step.optional
                  ? "border-dashed border-amber-300 bg-amber-50/70"
                  : "border-neutral-200/80 bg-white shadow-card"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full tabular-nums ${
                    step.optional
                      ? "bg-amber-100 text-amber-800"
                      : "bg-primary-light text-primary-700"
                  }`}
                >
                  Tahap {i + 1} &middot; {step.code}
                </span>
              </div>
              <h3 className="text-sm font-bold text-neutral-900">{step.title}</h3>
              <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
