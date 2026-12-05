import React, { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 transition-colors min-h-[36px] px-2 font-medium whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 transition-colors min-h-[36px] px-2 font-medium whitespace-nowrap"
        >
          <PlusSquare className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add to Home Screen</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Add Hold 'Em Lens to iPhone Home Screen"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#121720] border-t sm:border border-white/10 p-5 pb-7 shadow-2xl text-left"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1.5 bg-white/15 rounded-full mx-auto mb-4 sm:hidden" aria-hidden="true" />

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/apple-touch-icon.png"
                    alt="Hold 'Em Lens icon"
                    className="w-12 h-12 rounded-xl border border-white/10 shrink-0"
                  />
                  <div>
                    <h3 className="text-sm font-bold text-slate-100">
                      Add to Home Screen
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Use equity &amp; pot odds offline
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close installation guide"
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-3 text-xs text-slate-300">
                <li className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-white/[0.06] text-emerald-400 font-mono-tabular font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    Tap the <strong className="text-slate-100 inline-flex items-center gap-1">Share <Share className="w-3.5 h-3.5 inline text-emerald-400" aria-hidden="true" /></strong> button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-white/[0.06] text-emerald-400 font-mono-tabular font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Scroll down and tap <strong className="text-slate-100">Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
