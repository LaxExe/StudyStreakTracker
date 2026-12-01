"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { LayoutGrid, Tags, Film, LogOut } from "lucide-react";
import LeafLogLogo from "@/components/LeafLogLogo";

const navTabs = [
  { id: "dashboard", label: "Overview", href: "/dashboard", icon: LayoutGrid },
  { id: "trackers", label: "Trackers", href: "/trackers", icon: Tags },
  { id: "collections", label: "Collections", href: "/collections", icon: Film },
];

export default function Navbar() {
  const pathname = usePathname();
  const { user, signOut } = useAuth();

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#fafafa]/90 backdrop-blur-md border-b border-[#ebebeb] pt-safe">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-13 flex items-center justify-between gap-6">
          {/* Left: Clean Unboxed Brand + Borderless Tabs */}
          <div className="flex items-center gap-7 h-full">
            <Link
              href={user ? "/dashboard" : "/"}
              className="flex items-center gap-2 select-none group"
            >
              <LeafLogLogo size={20} />
              <span className="font-semibold text-sm tracking-tight text-[#171717] lowercase group-hover:opacity-75 transition-opacity">
                leaflog
              </span>
            </Link>

            {user && (
              <nav className="hidden sm:flex items-center gap-5 h-full">
                {navTabs.map((tab) => {
                  const isActive =
                    pathname === tab.href ||
                    pathname.startsWith(tab.href + "/");
                  return (
                    <Link
                      key={tab.id}
                      href={tab.href}
                      className={`relative h-full inline-flex items-center text-xs transition-colors select-none ${
                        isActive
                          ? "text-[#171717] font-medium"
                          : "text-[#737373] hover:text-[#171717]"
                      }`}
                    >
                      <span>{tab.label}</span>
                      {isActive && (
                        <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#171717]" />
                      )}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Right: Clean Unboxed Handle + Sign Out */}
          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-[#737373]">
                  @{user.username}
                </span>
                <button
                  onClick={() => signOut()}
                  title="Sign out"
                  className="p-1 text-[#a8a8a8] hover:text-[#171717] transition-colors active:scale-95 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  href="/login"
                  className="text-xs text-[#525252] hover:text-[#171717] transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/login?mode=signup"
                  className="text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] px-3 py-1.5 rounded-[5px] transition-all active:scale-95"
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
        <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#fafafa]/95 backdrop-blur-md border-t border-[#ebebeb] px-3 py-1.5 pb-safe">
          <div className="grid grid-cols-3 gap-1">
            {navTabs.map((tab) => {
              const isActive =
                pathname === tab.href || pathname.startsWith(tab.href + "/");
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.id}
                  href={tab.href}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 text-[11px] font-medium transition-colors active:scale-95 ${
                    isActive ? "text-[#171717]" : "text-[#8c959f]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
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
