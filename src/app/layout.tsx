import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/navbar";

export const metadata: Metadata = {
  title: "Elite Designs",
  description: "A Next.js starter prepared for 3D motion websites.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-neutral-950">
        <div className="fixed inset-0 -z-10 bg-neutral-950" aria-hidden="true">
          <div className="hero-grid" />
          <div className="hero-noise" />
        </div>
        <Navbar />
        {children}
      </body>
    </html>
  );
}
