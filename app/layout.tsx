import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI İlaç Analiz Asistanı — nejdettut.com",
  description:
    "İlaç kutusunun fotoğrafını yükle, yapay zekâ Gemini Vision ile ilacı tanısın ve anlaşılır dilde bilgi özeti üretsin. Tanı/tedavi önerisi değildir.",
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
