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
  metadataBase: new URL("https://studystreak-tracker-mauve.vercel.app"),
  title: {
    default: "StudyStreak Tracker",
    template: "%s · StudyStreak Tracker",
  },
  description:
    "Log 3–5 daily highlights by voice or text, weight each effort from 1–10, and grow a unique plant for every tracker.",
  applicationName: "StudyStreak Tracker",
  openGraph: {
    title: "StudyStreak Tracker",
    description:
      "Voice-first daily highlights, weighted 10-step contribution wall, and a living plant for every tracker.",
    url: "https://studystreak-tracker-mauve.vercel.app",
    siteName: "StudyStreak Tracker",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "StudyStreak Tracker",
    description:
      "Voice-first daily highlights, weighted 10-step contribution wall, and a living plant for every tracker.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "StudyStreak",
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
