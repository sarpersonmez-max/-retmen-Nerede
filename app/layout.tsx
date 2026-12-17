import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Öğretmen Nerede? — Veli Bilgilendirme ve Konum Takip',
  description:
    'Okul ziyaretlerinde velilerin öğretmenlerin anlık ders ve nöbet konumlarını hızlıca öğrenebileceği bilgilendirme sistemi.',
  openGraph: {
    title: 'Öğretmen Nerede? — Veli Bilgilendirme ve Konum Takip',
    description:
      'Okul ziyaretlerinde velilerin öğretmenlerin anlık ders ve nöbet konumlarını hızlıca öğrenebileceği bilgilendirme sistemi.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Öğretmen Nerede? — Veli Bilgilendirme ve Konum Takip',
    description:
      'Okul ziyaretlerinde velilerin öğretmenlerin anlık ders ve nöbet konumlarını hızlıca öğrenebileceği bilgilendirme sistemi.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="tr"
      className={`${plusJakartaSans.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
