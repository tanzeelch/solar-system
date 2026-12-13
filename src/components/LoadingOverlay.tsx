'use client';

interface LoadingOverlayProps {
  progress: number;
  visible: boolean;
  status: string;
}

export default function LoadingOverlay({ progress, visible, status }: LoadingOverlayProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#03050d] px-6 text-center transition-opacity duration-500"
    >
      {/* Subtle orbital emblem */}
      <div className="relative mb-8 flex h-24 w-24 items-center justify-center">
        <div className="absolute inset-0 animate-spin rounded-full border border-[#4da3ff]/25 border-t-[#4da3ff]" style={{ animationDuration: '4s' }} />
        <div className="absolute inset-3 animate-spin rounded-full border border-[#9b72ff]/25 border-b-[#9b72ff]" style={{ animationDuration: '6s', animationDirection: 'reverse' }} />
        <div className="h-5 w-5 rounded-full bg-gradient-to-br from-[#ffc857] to-[#ff7b29] shadow-[0_0_24px_rgba(255,200,87,0.75)]" />
      </div>

      <p className="font-mono text-[11px] uppercase tracking-[0.32em] text-[#4da3ff]">
        SOLARIS PLANETARIUM
      </p>
      <h2 className="mt-3 text-base font-medium tracking-[0.16em] text-white sm:text-lg">
        PREPARING YOUR JOURNEY THROUGH SPACE...
      </h2>

      {/* Actual progress indicator */}
      <div className="mt-6 w-full max-w-xs">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#101827]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#4da3ff] via-[#9b72ff] to-[#ffc857] transition-all duration-300"
            style={{ width: `${Math.max(8, Math.min(100, progress))}%` }}
          />
        </div>
        <div className="mt-2.5 flex items-center justify-between font-mono text-[11px] text-[#a8b4c8]">
          <span className="truncate pr-3">{status}</span>
          <span className="shrink-0 text-white">{progress}%</span>
        </div>
      </div>
    </div>
  );
}
