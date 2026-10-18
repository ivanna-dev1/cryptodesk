import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CryptoDesk",
  description: "CryptoDesk — робочий стіл для криптовалют",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="uk">
      <body>{children}</body>
    </html>
  );
}
