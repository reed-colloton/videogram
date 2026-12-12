import type { Metadata } from 'next';
import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import './globals.css';
export const metadata: Metadata = {
  title: 'Videogram — Narrated video answers',
  icons: { icon: '/favicon.svg' },
  description:
    'A conversation in video. Ask a question, watch a narrated answer, and keep the conversation going.',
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
