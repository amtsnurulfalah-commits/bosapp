import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ToastProvider } from "@/components/ui/toast-host";
import "./globals.css";
import "@/styles/print.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "BOSAPP",
    template: "%s — BOSAPP",
  },
  description:
    "Platform SaaS multi-tenant pengelolaan 10 tipe dokumen SPJ pengadaan dana BOS untuk sekolah dan madrasah.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="app-bg font-sans antialiased text-neutral-800">
        <ToastProvider>{children}</ToastProvider>
        <div id="print-root" aria-hidden="true" />
      </body>
    </html>
  );
}
