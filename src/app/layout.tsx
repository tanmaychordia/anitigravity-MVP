import type { Metadata, Viewport } from 'next';
import { SwRegistrar } from '@/components/SwRegistrar';
import { AppStateProvider } from '@/context/AppStateContext';
import './globals.css';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

export const metadata: Metadata = {
  title: 'Autopay Tracker — Every auto-debit in one place',
  description:
    'See every auto-debit in one place, know what renews next, and cancel what you don’t use. Nothing leaves your device.',
  manifest: `${basePath}/manifest.webmanifest`,
  icons: {
    icon: `${basePath}/icons/icon-192.png`,
    apple: `${basePath}/icons/icon-192.png`,
  },
};

export const viewport: Viewport = {
  themeColor: '#0D6E6E',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-canvas text-ink">
        <SwRegistrar />
        <AppStateProvider>{children}</AppStateProvider>
      </body>
    </html>
  );
}
