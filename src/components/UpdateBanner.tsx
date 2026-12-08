import React, { useState } from 'react';

interface UpdateBannerProps {
  visible: boolean;
  remoteBuildId: string | null;
  onSaveAndRefresh: () => Promise<void> | void;
  onDismiss: () => void;
}

export const UpdateBanner: React.FC<UpdateBannerProps> = ({
  visible,
  remoteBuildId,
  onSaveAndRefresh,
  onDismiss,
}) => {
  const [reloading, setReloading] = useState(false);

  if (!visible) return null;

  const handleRefresh = async () => {
    if (reloading) return;
    setReloading(true);
    await onSaveAndRefresh();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,460px)] pointer-events-auto"
    >
      <div className="pixel-panel-warm px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-[0_8px_0_rgba(0,0,0,0.75)]">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 bg-emerald-400 animate-pulse shrink-0" />
            <span className="font-pixel text-[11px] text-amber-200 tracking-wide">
              NEW UPDATE AVAILABLE
            </span>
            {remoteBuildId && (
              <span className="font-mono-num text-[10px] text-slate-300 truncate">
                ({remoteBuildId})
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-200 mt-0.5 leading-snug">
            A newer Git release is live. Your student progress will be saved safely before refreshing.
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={reloading}
            onClick={handleRefresh}
            className="pixel-btn bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-pixel text-[10px] px-3 py-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            {reloading ? 'Saving...' : 'Save & Refresh'}
          </button>
          <button
            type="button"
            disabled={reloading}
            onClick={onDismiss}
            className="pixel-btn bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-600 font-pixel text-[10px] px-2.5 py-1.5 cursor-pointer"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
};
