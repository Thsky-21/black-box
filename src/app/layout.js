import './globals.css';

export const metadata = {
  title: 'BlackBox · EIE Techfest',
  description: 'Multi-checkpoint puzzle gauntlet platform',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-[#0a0a0f] text-slate-200 antialiased">{children}</body>
    </html>
  );
}
