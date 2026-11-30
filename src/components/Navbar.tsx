"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { LayoutGrid, Tags, LogOut } from "lucide-react";

const navTabs = [
  { id: "dashboard", label: "Overview", href: "/dashboard", icon: LayoutGrid },
  { id: "trackers", label: "Trackers", href: "/trackers", icon: Tags },
];

export default function Navbar() {
  const pathname = usePathname();
  const { user, signOut } = useAuth();

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#fafafa]/90 backdrop-blur-md border-b border-[#d8dee4] pt-safe">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-13 flex items-center justify-between gap-4">
          {/* Brand */}
          <Link
            href={user ? "/dashboard" : "/"}
            className="flex items-center gap-2 select-none group"
          >
            <span
              className="grid grid-cols-2 gap-[2px] p-[2px] border border-[#d8dee4] rounded-[4px] bg-white"
              aria-hidden="true"
            >
              <span className="w-2 h-2 rounded-[1px] bg-[#9be9a8]" />
              <span className="w-2 h-2 rounded-[1px] bg-[#40c463]" />
              <span className="w-2 h-2 rounded-[1px] bg-[#30a14e]" />
              <span className="w-2 h-2 rounded-[1px] bg-[#216e39]" />
            </span>
            <span className="font-semibold text-sm sm:text-base tracking-tight text-[#171717] lowercase group-hover:opacity-80 transition-opacity">
              studystreak
            </span>
          </Link>

          {/* Desktop Navigation */}
          {user && (
            <nav className="hidden sm:flex items-center p-0.5 bg-[#f0f2f4] rounded-[6px] border border-[#d8dee4]">
              {navTabs.map((tab) => {
                const isActive =
                  pathname === tab.href || pathname.startsWith(tab.href + "/");
                const Icon = tab.icon;
                return (
                  <Link
                    key={tab.id}
                    href={tab.href}
                    className={`flex items-center gap-1.5 px-3 py-1 text-xs rounded-[4px] transition-all duration-150 select-none active:scale-95 ${
                      isActive
                        ? "bg-white text-[#171717] shadow-2xs border border-[#d8dee4]/80 font-medium"
                        : "text-[#525252] hover:text-[#171717] border border-transparent"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Right Action */}
          <div className="flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-[#171717] bg-white border border-[#d8dee4] px-2.5 py-1 rounded-[4px] shadow-2xs">
                  @{user.username}
                </span>
                <button
                  onClick={() => signOut()}
                  title="Sign out"
                  className="p-1.5 text-[#737373] hover:text-[#171717] hover:bg-[#f0f2f4] border border-transparent hover:border-[#d8dee4] rounded-[4px] transition-all active:scale-95 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="text-xs font-medium text-[#525252] hover:text-[#171717] px-3 py-1.5 rounded-[6px] border border-transparent hover:border-[#d8dee4] hover:bg-white transition-all active:scale-95"
                >
                  Sign in
                </Link>
                <Link
                  href="/login?mode=signup"
                  className="text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] border border-[#1b7f37] px-3 py-1.5 rounded-[6px] shadow-2xs transition-all active:scale-95"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Dock */}
      {user && (
        <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#d8dee4] px-3 py-1.5 pb-safe">
          <div className="grid grid-cols-2 gap-1.5">
            {navTabs.map((tab) => {
              const isActive =
                pathname === tab.href || pathname.startsWith(tab.href + "/");
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.id}
                  href={tab.href}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-[6px] text-xs font-medium transition-all active:scale-95 border ${
                    isActive
                      ? "bg-[#f6f8fa] text-[#171717] border-[#d8dee4]"
                      : "text-[#737373] border-transparent"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
}
