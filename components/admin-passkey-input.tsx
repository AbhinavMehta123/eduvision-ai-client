'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Loader2,
  Grid3X3,
  Upload,
  FileKey2,
  ShieldCheck
} from 'lucide-react';
import api from '@/lib/api';

type EntryMode = 'passkey' | 'segmented' | 'keyfile';

interface AdminPasskeyInputProps {
  value: string;
  onChange: (val: string) => void;
  onVerifiedChange?: (isValid: boolean | null) => void;
  compact?: boolean;
}

const SEGMENT_LENGTH = 9;

export const AdminPasskeyInput: React.FC<AdminPasskeyInputProps> = ({
  value,
  onChange,
  onVerifiedChange,
  compact = false
}) => {
  const [mode, setMode] = useState<EntryMode>('passkey');
  const [showSecret, setShowSecret] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verificationState, setVerificationState] = useState<'idle' | 'valid' | 'invalid'>('idle');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [segments, setSegments] = useState<string[]>(Array(SEGMENT_LENGTH).fill(''));

  const segmentRefs = useRef<(HTMLInputElement | null)[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Keep segmented array in sync if external value is cleared or prefilled
  useEffect(() => {
    if (mode === 'segmented') {
      const chars = value.slice(0, SEGMENT_LENGTH).split('');
      const next = Array(SEGMENT_LENGTH)
        .fill('')
        .map((_, idx) => chars[idx] || '');
      setSegments(next);
    }
  }, [mode, value]);

  // Debounced live verification against backend /auth/verify-passkey
  useEffect(() => {
    const trimmed = value.trim();
    if (!trimmed || trimmed.length < 4) {
      setVerificationState('idle');
      onVerifiedChange?.(null);
      return;
    }

    const timer = setTimeout(async () => {
      setVerifying(true);
      try {
        const res = await api.post('/auth/verify-passkey', { passkey: trimmed });
        const valid = Boolean(res.data?.valid);
        setVerificationState(valid ? 'valid' : 'invalid');
        onVerifiedChange?.(valid);
      } catch {
        setVerificationState('idle');
        onVerifiedChange?.(null);
      } finally {
        setVerifying(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [value, onVerifiedChange]);

  const handleSegmentChange = (idx: number, char: string) => {
    const clean = char.replace(/\s/g, '');
    if (clean.length > 1) {
      // Handle paste across boxes
      const chars = clean.slice(0, SEGMENT_LENGTH).split('');
      const next = Array(SEGMENT_LENGTH)
        .fill('')
        .map((_, i) => chars[i] || '');
      setSegments(next);
      onChange(next.join(''));
      const focusIdx = Math.min(chars.length, SEGMENT_LENGTH - 1);
      segmentRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...segments];
    next[idx] = clean;
    setSegments(next);
    onChange(next.join(''));

    if (clean && idx < SEGMENT_LENGTH - 1) {
      segmentRefs.current[idx + 1]?.focus();
    }
  };

  const handleSegmentKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !segments[idx] && idx > 0) {
      segmentRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      segmentRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < SEGMENT_LENGTH - 1) {
      segmentRefs.current[idx + 1]?.focus();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '').trim();
      onChange(text);
    };
    reader.readAsText(file);
  };

  return (
    <div
      className={`${
        compact ? 'p-3' : 'p-3.5 sm:p-4'
      } bg-indigo-50/70 border border-indigo-200 rounded-2xl animate-in fade-in space-y-3`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-indigo-900 font-bold text-xs">
          <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>Faculty Passkey Authorization</span>
        </div>

        {/* Live verification pill */}
        {verifying ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-700 bg-white px-2 py-0.5 rounded-full border border-indigo-200">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>Checking...</span>
          </span>
        ) : verificationState === 'valid' ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-300">
            <CheckCircle2 className="w-3 h-3" />
            <span>Passkey Verified</span>
          </span>
        ) : verificationState === 'invalid' ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-300">
            <XCircle className="w-3 h-3" />
            <span>Invalid Key</span>
          </span>
        ) : null}
      </div>

      {/* Mode Switcher Tabs: 3 Different Ways to Enter Passkey */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-indigo-100/80 rounded-xl border border-indigo-200/80">
        <button
          type="button"
          onClick={() => setMode('passkey')}
          className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg text-[11px] font-bold transition-all ${
            mode === 'passkey'
              ? 'bg-white text-indigo-800 shadow-xs'
              : 'text-indigo-700/75 hover:text-indigo-900'
          }`}
        >
          <KeyRound className="w-3 h-3 shrink-0" />
          <span className="truncate">Passkey</span>
        </button>

        <button
          type="button"
          onClick={() => setMode('segmented')}
          className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg text-[11px] font-bold transition-all ${
            mode === 'segmented'
              ? 'bg-white text-indigo-800 shadow-xs'
              : 'text-indigo-700/75 hover:text-indigo-900'
          }`}
        >
          <Grid3X3 className="w-3 h-3 shrink-0" />
          <span className="truncate">Key Grid</span>
        </button>

        <button
          type="button"
          onClick={() => setMode('keyfile')}
          className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg text-[11px] font-bold transition-all ${
            mode === 'keyfile'
              ? 'bg-white text-indigo-800 shadow-xs'
              : 'text-indigo-700/75 hover:text-indigo-900'
          }`}
        >
          <FileKey2 className="w-3 h-3 shrink-0" />
          <span className="truncate">Key File</span>
        </button>
      </div>

      {/* Mode 1: Direct Masked Passkey + Visibility Toggle */}
      {mode === 'passkey' && (
        <div className="space-y-1.5">
          <div className="relative">
            <KeyRound className="w-4 h-4 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showSecret ? 'text' : 'password'}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Enter Faculty Passkey or Invite Token"
              className="w-full pl-9 pr-10 py-2.5 bg-white border border-indigo-300 rounded-xl text-base sm:text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={() => setShowSecret(!showSecret)}
              title={showSecret ? 'Hide Passkey' : 'Show Passkey'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-indigo-500 hover:text-indigo-800 rounded-md"
            >
              {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-indigo-700/90 leading-snug">
            Enter your institutional passkey or paste a faculty invite token (<code className="font-mono bg-white/80 px-1 rounded">EDUVISION-FACULTY:...</code>).
          </p>
        </div>
      )}

      {/* Mode 2: Segmented Character Security Key Grid */}
      {mode === 'segmented' && (
        <div className="space-y-2">
          <div className="grid grid-cols-9 gap-1 sm:gap-1.5">
            {segments.map((char, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  segmentRefs.current[idx] = el;
                }}
                type="text"
                inputMode="text"
                maxLength={SEGMENT_LENGTH}
                value={char}
                onChange={(e) => handleSegmentChange(idx, e.target.value)}
                onKeyDown={(e) => handleSegmentKeyDown(idx, e)}
                aria-label={`Passkey character ${idx + 1}`}
                className="w-full h-9 sm:h-10 text-center font-mono font-bold text-sm sm:text-xs bg-white border border-indigo-300 rounded-lg text-neutral-900 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/30"
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-[11px] text-indigo-700/90">
            <span>Enter or paste passkey characters across slots</span>
            {value && (
              <button
                type="button"
                onClick={() => {
                  setSegments(Array(SEGMENT_LENGTH).fill(''));
                  onChange('');
                  segmentRefs.current[0]?.focus();
                }}
                className="text-indigo-700 hover:underline font-semibold shrink-0 ml-2"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mode 3: Upload Institutional Key File (.key / .txt / .json) */}
      {mode === 'keyfile' && (
        <div className="space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".key,.txt,.json"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-3 px-3 rounded-xl border-2 border-dashed border-indigo-300 hover:border-indigo-500 bg-white/80 hover:bg-white transition-all flex flex-col items-center justify-center gap-1 text-center"
          >
            <Upload className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold text-indigo-900">
              {uploadedFileName ? `Loaded: ${uploadedFileName}` : 'Upload Faculty Key File (.key, .txt, .json)'}
            </span>
            <span className="text-[10px] text-indigo-600">
              Reads passkey token automatically from local credential file
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
