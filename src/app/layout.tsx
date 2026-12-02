import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Voicer DZ — استوديو الدارجة الجزائرية واستنساخ الأصوات",
  description:
    "منصة ذكاء اصطناعي موحدة تجمع بين تحويل النص إلى صوت بالدارجة الجزائرية (مستلهم من Voice213) واستنساخ وتحويل الأصوات عبر رفع المقاطع الصوتية (مستلهم من ElevenLabs).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className="dark">
      <body className={`${cairo.className} min-h-screen antialiased selection:bg-emerald-500/30 selection:text-emerald-200`}>
        {children}
      </body>
    </html>
  );
}
