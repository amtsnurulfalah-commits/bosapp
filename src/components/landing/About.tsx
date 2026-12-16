import React from "react";

export function About() {
  return (
    <section id="tentang" className="py-16 px-4">
      <div className="max-w-4xl mx-auto text-center space-y-4">
        <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900">
          Dirancang Khusus untuk Bendahara Sekolah &amp; Madrasah
        </h2>
        <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
          BOSAPP hadir untuk menghilangkan pekerjaan menyalin ulang data antar
          dokumen pengadaan dana BOS. Setiap satuan pendidikan memiliki ruang
          kerja terisolasi dengan KOP surat, logo, zona waktu, dan format
          penomoran sendiri — tanpa perlu instalasi rumit di komputer.
        </p>
      </div>
    </section>
  );
}
