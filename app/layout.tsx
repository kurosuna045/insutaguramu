import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Cormorant_Garamond, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-serif',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Our Photo — HStorage 連携フォトSNS',
  description:
    '写真とフィルムの世界観を共有し、HStorage クラウドストレージと直リンク連携できるビジュアルSNSアプリ。',
  openGraph: {
    title: 'Our Photo — HStorage 連携フォトSNS',
    description:
      '写真とフィルムの世界観を共有し、HStorage クラウドストレージと直リンク連携できるビジュアルSNSアプリ。',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Our Photo — HStorage 連携フォトSNS',
    description:
      '写真とフィルムの世界観を共有し、HStorage クラウドストレージと直リンク連携できるビジュアルSNSアプリ。',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ja"
      className={`${plusJakarta.variable} ${cormorant.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="bg-[#eef2f7] text-[#141413] dark:bg-[#101216] dark:text-[#F4F4F2] selection:bg-blue-200 selection:text-blue-950 transition-colors duration-200"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
