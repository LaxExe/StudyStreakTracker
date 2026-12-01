"use client";

import React, { useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { CollectionSession, formatDurationShort } from "@/types/collection";
import { formatDateHeading } from "@/lib/stats";
import { getLocalVideoBlob } from "@/lib/videoDb";

interface SessionVideoCardProps {
  session: CollectionSession;
  onDelete: (session: CollectionSession) => Promise<void>;
}

function SessionVideoCard({ session, onDelete }: SessionVideoCardProps) {
  const [src, setSrc] = useState<string>(session.videoUrl || "");
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    let objectUrl: string | null = null;
    if (session.videoUrl) {
      setSrc(session.videoUrl);
      return;
    }
    if (session.localBlobKey) {
      void getLocalVideoBlob(session.localBlobKey).then((blob) => {
        if (blob) {
          objectUrl = URL.createObjectURL(blob);
          setSrc(objectUrl);
        }
      });
    }
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [session.videoUrl, session.localBlobKey]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed]);

  return (
    <div className="space-y-1.5 py-2.5">
      <div className="aspect-video w-full rounded-[6px] overflow-hidden bg-[#171717] border border-[#d8dee4]">
        {src ? (
          <video
            ref={videoRef}
            src={src}
            controls
            playsInline
            loop
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs font-mono text-[#737373]">
            Video unavailable on this device
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
        <span className="text-[#525252]">
          {formatDurationShort(session.durationSeconds)} →{" "}
          {session.videoDurationSeconds}s
        </span>

        <div className="flex items-center gap-1.5">
          {([1, 2, 4] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpeed(s)}
              className={`px-1.5 py-0.5 rounded-[3px] cursor-pointer transition-colors ${
                speed === s
                  ? "bg-[#171717] text-white"
                  : "text-[#737373] hover:text-[#171717]"
              }`}
            >
              {s}×
            </button>
          ))}

          <button
            type="button"
            onClick={() => void onDelete(session)}
            title="Delete time-lapse"
            className="p-1 text-[#a8a8a8] hover:text-[#cf222e] rounded-[4px] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface CollectionDayViewerProps {
  selectedDate: string;
  sessions: CollectionSession[];
  onDeleteSession: (session: CollectionSession) => Promise<void>;
}

export default function CollectionDayViewer({
  selectedDate,
  sessions,
  onDeleteSession,
}: CollectionDayViewerProps) {
  const daySessions = sessions
    .filter((s) => s.date === selectedDate)
    .sort((a, b) => b.createdAt - a.createdAt);

  const totalSec = daySessions.reduce((acc, s) => acc + s.durationSeconds, 0);

  return (
    <section className="pt-4 border-t border-[#ebebeb] space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#171717]">
          {formatDateHeading(selectedDate)}
        </span>
        <span className="text-[11px] font-mono text-[#a8a8a8]">
          {daySessions.length > 0 ? formatDurationShort(totalSec) : "0"}
        </span>
      </div>

      {daySessions.length === 0 ? (
        <p className="py-4 text-xs font-mono text-[#a8a8a8]">
          No time-lapses recorded
        </p>
      ) : (
        <div className="divide-y divide-[#ebebeb]">
          {daySessions.map((session) => (
            <SessionVideoCard
              key={session.id}
              session={session}
              onDelete={onDeleteSession}
            />
          ))}
        </div>
      )}
    </section>
  );
}
