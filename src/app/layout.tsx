import type { Metadata } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { brandName } from "@/lib/brand";
import "./globals.css";

const source = Source_Sans_3({
  variable: "--font-source",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: brandName,
    template: `%s · ${brandName}`,
  },
  description: "Buy a token, enter it, and get online. Time starts when the token is first used.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${source.variable} ${fraunces.variable} min-h-screen font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
