import type { Metadata } from 'next';
import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import './globals.css';
import './live.css';
export const metadata: Metadata = {
  title: 'Videogram — A visual conversation',
  icons: { icon: '/favicon.svg' },
  description:
    'Talk or type and watch illustrations, forecasts and narrated explanations unfold as you chat.',
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
