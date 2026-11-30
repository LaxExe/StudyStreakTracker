import React from "react";

export default function Footer() {
  return (
    <footer className="border-t border-[#ebebeb] bg-[#fafafa] mt-auto hidden sm:block">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-11 flex items-center justify-between text-[11px] font-mono text-[#737373]">
        <span>studystreak</span>
        <a
          href="https://github.com/LaxExe/StudyStreakTracker"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-[#171717] transition-colors"
        >
          github/LaxExe/StudyStreakTracker
        </a>
      </div>
    </footer>
  );
}
