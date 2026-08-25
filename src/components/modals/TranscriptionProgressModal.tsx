import React, { useEffect, useState } from 'react';
import { Loader2, Mic, Sparkles, FileAudio, CheckCircle2 } from 'lucide-react';

export interface TranscriptionProgressModalProps {
  isOpen: boolean;
  progress?: number;
  onComplete?: () => void;
}

export const TranscriptionProgressModal: React.FC<TranscriptionProgressModalProps> = ({
  isOpen,
  progress = 100,
  onComplete,
}) => {
  const [stage, setStage] = useState<'extracting' | 'transcribing' | 'aligning' | 'emphasizing'>('extracting');

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (progress < 25) setStage('extracting');
    else if (progress < 70) setStage('transcribing');
    else if (progress < 90) setStage('aligning');
    else setStage('emphasizing');
    if (progress >= 100) onComplete?.();
  }, [isOpen, progress, onComplete]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 font-sans select-none">
      <div className="bg-[#121316] border border-[#272830] rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl">
        
        {/* Title */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <Sparkles size={20} />
          </div>
          <div>
            <h3 className="text-white font-bold text-sm">Generating Project Captions</h3>
            <span className="text-xs text-[#71717A]">AI speech recognition & acoustic alignment</span>
          </div>
        </div>

        {/* Progress Bar & Readout */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-[#A1A1AA]">
              {stage === 'extracting' && 'Extracting Audio Track (0-25%)'}
              {stage === 'transcribing' && 'Neural Speech Recognition (25-70%)'}
              {stage === 'aligning' && 'Acoustic Syllable Alignment (70-90%)'}
              {stage === 'emphasizing' && 'Applying Smart Auto-Emphasis (90-100%)'}
            </span>
            <span className="text-amber-400 font-bold">{progress}%</span>
          </div>

          <div className="h-2 w-full bg-[#1C1D24] rounded-full overflow-hidden border border-[#2A2B33]">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-amber-400 rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Stage Checklist */}
        <div className="space-y-2 pt-2 border-t border-[#22242A] text-xs">
          <div className={`flex items-center gap-2 ${progress >= 25 ? 'text-emerald-400' : 'text-[#71717A]'}`}>
            {progress >= 25 ? <CheckCircle2 size={14} /> : <FileAudio size={14} />}
            <span>1. Audio Isolation & Waveform Extraction</span>
          </div>

          <div className={`flex items-center gap-2 ${progress >= 70 ? 'text-emerald-400' : progress >= 25 ? 'text-amber-400' : 'text-[#71717A]'}`}>
            {progress >= 70 ? <CheckCircle2 size={14} /> : <Mic size={14} />}
            <span>2. DeepSpeech / Whisper Transcription</span>
          </div>

          <div className={`flex items-center gap-2 ${progress >= 90 ? 'text-emerald-400' : progress >= 70 ? 'text-amber-400' : 'text-[#71717A]'}`}>
            {progress >= 90 ? <CheckCircle2 size={14} /> : <Loader2 size={14} className="animate-spin" />}
            <span>3. Word-Level Timecode Sync</span>
          </div>

          <div className={`flex items-center gap-2 ${progress >= 100 ? 'text-emerald-400' : progress >= 90 ? 'text-amber-400' : 'text-[#71717A]'}`}>
            {progress >= 100 ? <CheckCircle2 size={14} /> : <Sparkles size={14} />}
            <span>4. Auto-Emphasis & Caption Styling</span>
          </div>
        </div>

      </div>
    </div>
  );
};