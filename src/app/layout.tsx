import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pushbike Academy",
  description: "Sistem manajemen akademi pushbike untuk banyak komunitas.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
