import Link from "next/link";
import type { Metadata } from "next";
import { Card, CardBody } from "@/components/ui/Card";
import { IconBuilding } from "@/components/ui/Icons";
import { SignOutButton } from "./SignOutButton";

export const metadata: Metadata = {
  title: "Belum Tergabung",
};

export default function BergabungPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md animate-scale-in">
        <CardBody className="text-center space-y-5 p-8">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-primary-light text-primary flex items-center justify-center">
            <IconBuilding className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold text-neutral-900">
              Anda belum tergabung di sekolah mana pun
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Akun Google Anda belum terhubung dengan satuan pendidikan maupun
              undangan aktif. Daftarkan sekolah/madrasah baru untuk memulai masa
              coba gratis 7 hari, atau minta admin sekolah Anda mengirim
              undangan.
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            <Link
              href="/daftar"
              className="btn-primary-grad w-full inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white rounded-xl"
            >
              Daftarkan Sekolah / Madrasah Baru
            </Link>
            <SignOutButton />
          </div>
        </CardBody>
      </Card>
    </main>
  );
}
