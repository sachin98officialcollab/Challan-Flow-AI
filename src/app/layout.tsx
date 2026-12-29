import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: "ChallanFlow AI — Enterprise Job-Work & Manufacturing ERP",
  description:
    "AI-native Delivery Challan OCR, GST Section 143 / ITC-04 compliance, wastage reconciliation, and real-time job-work inventory ledger for Indian MSMEs.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark`}
      suppressHydrationWarning
    >
      <body className="relative min-h-screen overflow-x-hidden font-sans antialiased selection:bg-sky-400/30 selection:text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -top-32 -left-24 h-96 w-96 rounded-full bg-rose-500/20 blur-3xl" />
          <div className="absolute top-12 -right-28 h-[28rem] w-[28rem] rounded-full bg-sky-400/20 blur-3xl" />
          <div className="absolute -bottom-36 left-1/3 h-96 w-96 rounded-full bg-amber-300/15 blur-3xl" />
        </div>
        <div className="relative z-0">
          <ThemeProvider>{children}</ThemeProvider>
        </div>
      </body>
    </html>
  );
}
