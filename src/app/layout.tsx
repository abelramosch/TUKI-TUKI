import type { Metadata, Viewport } from 'next';
import { Fredoka, Nunito } from 'next/font/google';
import { PwaRegistrar } from '@/components/PwaRegistrar';
import './globals.css';

const fredoka = Fredoka({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-body',
});

export const metadata: Metadata = {
  title: 'TUKI-TUKI · Finanzas en Pareja con Gatitos',
  description:
    'App de finanzas compartidas en tiempo real para parejas. Enlaza a los dos, registra ingresos y gastos y mira al instante lo que añade o quita tu pareja.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'TUKI-TUKI',
  },
  icons: {
    icon: '/images/icon-cat.jpg',
    apple: '/images/icon-cat.jpg',
  },
};

export const viewport: Viewport = {
  themeColor: '#FF5C8A',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${fredoka.variable} ${nunito.variable}`}>
      <body>
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}
