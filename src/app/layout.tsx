import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Smart Poultry Dashboard',
  description: 'Chicken Coop Monitoring & Environmental Control',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body className="bg-[#070d19] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}