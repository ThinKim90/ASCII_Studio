import type { Metadata } from "next";
import { VT323 } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/header";

const vt323 = VT323({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-vt323",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ASCII Studio",
  description: "Retro ASCII art studio for images and GIFs",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body
        className={`${vt323.variable} bg-[#040810] text-[#c4f7d6] antialiased`}
      >
        <div className="relative min-h-screen">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#163220_0%,#040810_65%,#010205_100%)] opacity-90" />
          <div className="absolute inset-0 mix-blend-screen opacity-40">
            <div className="noise h-full w-full" />
          </div>
          <div className="relative z-10 flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-[#3bff99]/30 bg-black/30 px-4 py-6 text-center text-xs text-[#3bff99]/70">
              © {new Date().getFullYear()} ASCII Studio. Crafted in retro style.
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
