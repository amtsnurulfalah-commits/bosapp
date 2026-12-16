import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Card, CardBody } from "@/components/ui/Card";
import { IconBuilding } from "@/components/ui/Icons";
import { checkIsSuperAdmin, getServerSession } from "@/lib/session";
import { hasDatabaseUrl } from "@/lib/db/pool";
import { withPlatformTx } from "@/lib/db/platform";
import { GoogleSignInButton } from "@/app/masuk/GoogleSignInButton";
import { RegisterTenantForm } from "./RegisterTenantForm";

export const metadata: Metadata = {
  title: "Daftar Sekolah",
};

export default async function DaftarPage() {
  const session = await getServerSession();

  if (session) {
    const isAdmin = await checkIsSuperAdmin(session.user.id, session.user.email);
    if (isAdmin) {
      redirect("/admin");
    }

    if (hasDatabaseUrl()) {
      const existing = await withPlatformTx(async (tx) => {
        const { rows } = await tx.query<{ school_id: string }>(
          ["memberships"],
          `select school_id from memberships where user_id = $1 limit 1`,
          [session.user.id]
        );
        return rows[0] ?? null;
      });
      if (existing) {
        redirect("/app/dashboard");
      }
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <Card className="w-full max-w-2xl animate-scale-in">
        <CardBody className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-primary text-white flex items-center justify-center shrink-0 shadow-sm">
                <IconBuilding className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-neutral-900">
                  Daftarkan Sekolah / Madrasah
                </h1>
                <p className="text-xs text-neutral-500">
                  Trial gratis 7 hari otomatis aktif setelah pendaftaran selesai.
                </p>
              </div>
            </div>
            <Link
              href="/"
              className="text-xs font-medium text-neutral-500 hover:text-neutral-800"
            >
              &larr; Beranda
            </Link>
          </div>

          {!session ? (
            <div className="space-y-4">
              <p className="text-sm text-neutral-600 leading-relaxed">
                Masuk terlebih dahulu menggunakan akun Google yang akan menjadi{" "}
                <strong>Admin Sekolah</strong>. Satu email Google hanya dapat
                terikat pada satu satuan pendidikan.
              </p>
              <GoogleSignInButton callbackURL="/daftar" />
            </div>
          ) : (
            <RegisterTenantForm userEmail={session.user.email} />
          )}
        </CardBody>
      </Card>
    </main>
  );
}
