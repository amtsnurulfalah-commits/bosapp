const FEATURES = [
  {
    title: "Penomoran Otomatis & Permanen",
    desc: "Template bebas per jenis dokumen dengan urutan high-water mark yang tidak pernah dipakai ulang meski dokumen dihapus.",
  },
  {
    title: "Autofill & Substitusi Negosiasi",
    desc: "Data pemasok, item, harga revisi, tanggal BA, hingga terbilang Kuitansi terisi otomatis dan terkunci agar selalu konsisten.",
  },
  {
    title: "Pratinjau & Cetak F4 / STT Lanskap",
    desc: "Satu komponen render untuk pratinjau layar, cetak browser F4/Folio, surat vendor serif, Surat Tanda Terima lanskap, dan Cetak Paket.",
  },
  {
    title: "Kirim PDF Langsung ke Email",
    desc: "Kirim dokumen tunggal maupun paket lengkap rantai SPJ sebagai lampiran PDF hingga 2 penerima langsung dari halaman pratinjau.",
  },
  {
    title: "Isolasi Multi-Tenant Ketat (RLS)",
    desc: "Satu email Google untuk satu sekolah. Dokumen tenant dijaga Row Level Security dan tidak dapat dibaca oleh Super Admin.",
  },
  {
    title: "Login Google & Sesi Aman 2 Jam",
    desc: "Tanpa repot mengingat kata sandi, dilengkapi meter sisa sesi langsung dan kontrol peran Admin Sekolah serta Staf Sekolah.",
  },
];

export function Features() {
  return (
    <section
      id="fitur"
      className="scroll-mt-20 py-14 sm:py-16 px-4 bg-white/70 border-y border-neutral-200/70"
    >
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900">
            Fitur Utama BOSAPP
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="bg-white border border-neutral-200/80 rounded-2xl p-6 shadow-card card-interactive space-y-2"
            >
              <h3 className="text-base font-bold text-neutral-900">{f.title}</h3>
              <p className="text-sm text-neutral-600 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
