import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { NavLinks } from "./NavLinks";
import { Providers } from "./providers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CryptoDesk",
  description: "Живі ціни криптовалют і гаманець MetaMask (Sepolia)",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="uk"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      {/* Тема — змінними на body (без правки globals.css): body і всі нащадки
          беруть --background / --foreground звідси, тож і сторінка Гаманця теж. */}
      <body className="flex min-h-full flex-col [color-scheme:dark] [--accent:#acd157] [--background:#0a0a23] [--card:#1b1b32] [--foreground:#ffffff]">
        <Providers>
          <header className="border-b border-foreground/10">
            <nav className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-3 sm:gap-4">
              <Link href="/" className="mr-2 font-semibold tracking-tight sm:mr-4">
                Crypto<span className="text-(--accent)">Desk</span>
              </Link>
              <NavLinks />
            </nav>
          </header>
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
