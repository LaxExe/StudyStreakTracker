import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { AuthProvider } from "@/context/AuthContext";

export const viewport: Viewport = {
  themeColor: "#fafafa",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://leaflog-app.vercel.app"),
  title: {
    default: "LeafLog",
    template: "%s · LeafLog",
  },
  description:
    "Log 3–5 daily highlights by voice or text, weight each effort from 1–10, and grow a unique plant for every tracker.",
  applicationName: "LeafLog",
  openGraph: {
    title: "LeafLog",
    description:
      "Voice-first daily highlights, weighted 10-step contribution wall, and a living plant shelf.",
    url: "https://leaflog-app.vercel.app",
    siteName: "LeafLog",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "LeafLog",
    description:
      "Voice-first daily highlights, weighted 10-step contribution wall, and a living plant shelf.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "LeafLog",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col bg-[#fafafa] text-[#171717] antialiased selection:bg-[#dafbe1] selection:text-[#171717]">
        <AuthProvider>
          <Navbar />
          <main className="flex-1 flex flex-col max-w-6xl w-full mx-auto px-3.5 sm:px-6 pb-24 sm:pb-10">
            {children}
          </main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
