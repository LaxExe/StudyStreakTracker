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
  title: "StudyStreak Tracker",
  description:
    "Developer-grade voice activity logger with a GitHub-style contribution wall and category filters.",
  applicationName: "StudyStreak Tracker",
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
