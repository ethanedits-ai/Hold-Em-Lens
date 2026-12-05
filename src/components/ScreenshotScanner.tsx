import React, { useRef, useState } from 'react';
import { Camera, Loader2, X, AlertCircle, CheckCircle2, WifiOff } from 'lucide-react';
import { CardCode } from '../lib/pokerEngine';

export interface ScannedHandResult {
  heroCards: CardCode[];
  boardCards: CardCode[];
  opponentsCount: number;
  raisingOpponentsCount: number;
  currentPot: number;
  amountToCall: number;
  notes: string;
}

interface ScreenshotScannerProps {
  isOnline?: boolean;
  onScanComplete: (result: ScannedHandResult) => void;
}

async function prepareImageForUpload(file: File): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            base64: dataUrl.split(',')[1] ?? '',
            mimeType: file.type || 'image/png',
            previewUrl: dataUrl,
          });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outMime = 'image/jpeg';
        const outDataUrl = canvas.toDataURL(outMime, 0.9);
        resolve({
          base64: outDataUrl.split(',')[1] ?? '',
          mimeType: outMime,
          previewUrl: outDataUrl,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const ScreenshotScanner: React.FC<ScreenshotScannerProps> = ({
  isOnline = true,
  onScanComplete,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastPreview, setLastPreview] = useState<string | null>(null);
  const [lastNotes, setLastNotes] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input so user can re-upload the same file if needed
    e.target.value = '';

    if (!isOnline || !navigator.onLine) {
      setErrorMsg('AI screenshot scanning requires Wi-Fi or cellular data. Manual equity & pot odds work offline.');
      return;
    }

    setErrorMsg(null);
    setIsScanning(true);

    try {
      const { base64, mimeType, previewUrl } = await prepareImageForUpload(file);
      setLastPreview(previewUrl);

      const response = await fetch('/api/scan-hand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to scan screenshot.');
      }

      const result: ScannedHandResult = {
        heroCards: Array.isArray(data.heroCards) ? data.heroCards : [],
        boardCards: Array.isArray(data.boardCards) ? data.boardCards : [],
        opponentsCount: Number(data.opponentsCount) || 1,
        raisingOpponentsCount: Number(data.raisingOpponentsCount) || 0,
        currentPot: Number(data.currentPot) || 0,
        amountToCall: Number(data.amountToCall) || 0,
        notes: typeof data.notes === 'string' ? data.notes : 'Hand details extracted.',
      };

      setLastNotes(result.notes);
      onScanComplete(result);
    } catch (err: unknown) {
      const msg = !navigator.onLine
        ? 'You are offline. Manual card selection, 25,000-run equity, and pot odds remain active.'
        : err instanceof Error
          ? err.message
          : 'Unable to analyze screenshot.';
      setErrorMsg(msg);
      setLastNotes(null);
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        disabled={!isOnline}
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Upload poker hand screenshot"
      />

      <button
        type="button"
        disabled={isScanning || !isOnline}
        onClick={() => inputRef.current?.click()}
        className={`w-full min-h-[54px] px-5 py-3.5 rounded-2xl font-bold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
          !isOnline
            ? 'bg-[#121720] border border-white/10 text-slate-400 cursor-not-allowed shadow-none'
            : 'bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-600/60 text-slate-950 shadow-lg shadow-emerald-950/40 active:scale-[0.985]'
        }`}
      >
        {!isOnline ? (
          <>
            <WifiOff className="w-5 h-5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="whitespace-nowrap">AI Scanner Unavailable Offline</span>
          </>
        ) : isScanning ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">Scanning Poker Table...</span>
          </>
        ) : (
          <>
            <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">Scan Hand Screenshot</span>
          </>
        )}
      </button>

      {!isOnline && (
        <p className="text-xs text-slate-400 text-center leading-snug">
          Offline Mode active — tap any card slot below for 25,000-run equity &amp; +EV pot odds.
        </p>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-red-950/40 border border-red-500/30 px-3.5 py-3 flex items-start gap-2.5 text-xs text-red-200"
        >
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-red-100">Scan failed</p>
            <p className="text-red-300/90 mt-0.5 leading-relaxed">{errorMsg}</p>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            aria-label="Dismiss error"
            className="min-h-[32px] min-w-[32px] flex items-center justify-center text-red-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {!errorMsg && lastNotes && lastPreview && (
        <div className="rounded-xl bg-[#121720] border border-white/[0.08] p-3 flex items-center gap-3">
          <img
            src={lastPreview}
            alt="Uploaded poker table screenshot"
            className="w-12 h-12 rounded-lg object-cover border border-white/10 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>AI Auto-Filled — Tap Any Card to Adjust</span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5 line-clamp-2 leading-snug">{lastNotes}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setLastPreview(null);
              setLastNotes(null);
            }}
            aria-label="Dismiss scan summary"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/[0.06] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
