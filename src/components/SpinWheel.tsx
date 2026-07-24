import React, { useEffect, useState, useRef } from 'react';
import { Sparkles, Trophy, CheckCircle2, Volume2, VolumeX, Users, RotateCw, Lock } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Group } from '../types';

interface SpinWheelProps {
  studentName: string;
  chosenGroup: Group;
  groups: Group[];
  onReset?: () => void;
}

const SLICE_COLORS = [
  '#6366f1', // Indigo
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#f43f5e', // Rose
  '#f97316', // Orange
  '#eab308', // Yellow
  '#10b981', // Emerald
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#a855f7', // Purple
  '#14b8a6', // Teal
  '#f43f5e', // Red
];

// Play click sound using Web Audio API
const playClickSound = (audioCtx: AudioContext | null) => {
  if (!audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(580, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, audioCtx.currentTime + 0.035);
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.035);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.04);
  } catch (e) {
    // ignore
  }
};

// Play victory chime
const playVictoryChime = (audioCtx: AudioContext | null) => {
  if (!audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const startTime = audioCtx.currentTime + idx * 0.09;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.2, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.4);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.42);
    });
  } catch (e) {
    // ignore
  }
};

export const SpinWheel: React.FC<SpinWheelProps> = ({
  studentName,
  chosenGroup,
  groups,
  onReset,
}) => {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const totalSlices = Math.max(groups.length, 1);
  const chosenIndex = groups.findIndex((g) => g.id === chosenGroup.id);
  const validChosenIndex = chosenIndex >= 0 ? chosenIndex : 0;

  // Initialize Web Audio Context
  useEffect(() => {
    try {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      audioCtxRef.current = null;
    }
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Auto-start spinning on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      startSpin();
    }, 400);

    return () => clearTimeout(timer);
  }, []);

  const startSpin = () => {
    if (isSpinning) return;

    setIsSpinning(true);
    setIsFinished(false);

    // Calculate rotation to land validChosenIndex at top (0 degrees / 12 o'clock)
    const sliceAngle = 360 / totalSlices;
    // Midpoint of slice i is (i + 0.5) * sliceAngle from 0 deg
    // To align midpoint to top 0 deg, clockwise rotation offset = 360 - (i + 0.5) * sliceAngle
    const sliceCenterOffset = 360 - (validChosenIndex + 0.5) * sliceAngle;
    const extraSpins = 6 * 360; // 6 full rotations
    const targetRotation = extraSpins + sliceCenterOffset;

    setRotation(targetRotation);

    // Ticking click sounds during spin simulation
    if (soundEnabled) {
      let clicks = 0;
      const totalDurationMs = 4200;
      const startTime = Date.now();

      const tickLoop = () => {
        const elapsed = Date.now() - startTime;
        if (elapsed < totalDurationMs) {
          // Progress 0 to 1
          const progress = elapsed / totalDurationMs;
          // Cubic ease-out delay formula
          const interval = 40 + Math.pow(progress, 2.5) * 350;
          
          playClickSound(audioCtxRef.current);
          clicks++;
          setTimeout(tickLoop, interval);
        }
      };

      setTimeout(tickLoop, 50);
    }

    // Finish Spin
    setTimeout(() => {
      setIsSpinning(false);
      setIsFinished(true);

      if (soundEnabled) {
        playVictoryChime(audioCtxRef.current);
      }

      // Fire victory confetti
      try {
        confetti({
          particleCount: 80,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#6366f1', '#a855f7', '#ec4899', '#10b981', '#f59e0b'],
        });
      } catch (e) {
        // ignore
      }
    }, 4300);
  };

  // Helper to draw SVG path for slice
  const getSlicePath = (index: number, total: number, radius: number) => {
    const angle = (2 * Math.PI) / total;
    const startAngle = index * angle - Math.PI / 2; // Offset by -90 deg so slice 0 starts at top
    const endAngle = (index + 1) * angle - Math.PI / 2;

    const x1 = radius + radius * Math.cos(startAngle);
    const y1 = radius + radius * Math.sin(startAngle);
    const x2 = radius + radius * Math.cos(endAngle);
    const y2 = radius + radius * Math.sin(endAngle);

    // Large arc flag
    const largeArcFlag = angle > Math.PI ? 1 : 0;

    return `M ${radius} ${radius} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
  };

  const svgRadius = 180;
  const sliceAngle = 360 / totalSlices;

  return (
    <div className="flex flex-col items-center justify-center space-y-6 w-full max-w-lg mx-auto py-2 animate-fade-in">
      
      {/* Sound Toggle */}
      <div className="w-full flex items-center justify-between px-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold">
          <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
          <span>Random Group Allocation Wheel</span>
        </div>

        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
          title={soundEnabled ? 'Mute Sound Effects' : 'Enable Sound Effects'}
        >
          {soundEnabled ? <Volume2 className="h-4 w-4 text-indigo-400" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
        </button>
      </div>

      {/* Wheel Wrapper with Top Pointer */}
      <div className="relative flex items-center justify-center p-4">
        
        {/* Top Pointer Arrow (12 o'clock) */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 z-20 drop-shadow-xl">
          <div className="w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[28px] border-t-amber-400 filter drop-shadow(0 2px 8px rgba(245, 158, 11, 0.8)) animate-bounce" />
        </div>

        {/* Outer Glow Ring */}
        <div className={`p-3.5 rounded-full bg-slate-900 border-4 border-slate-800 shadow-2xl transition-all duration-500 ${
          isSpinning ? 'shadow-indigo-500/30 border-indigo-500/50' : isFinished ? 'shadow-emerald-500/40 border-emerald-500/60 ring-4 ring-emerald-500/20' : ''
        }`}>
          
          {/* Rotating SVG Wheel */}
          <div
            className="w-72 h-72 sm:w-80 sm:h-80 rounded-full overflow-hidden shadow-inner relative"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: isSpinning
                ? 'transform 4.3s cubic-bezier(0.15, 0.9, 0.2, 1)'
                : 'none',
            }}
          >
            <svg
              viewBox={`0 0 ${svgRadius * 2} ${svgRadius * 2}`}
              className="w-full h-full"
            >
              {groups.map((grp, idx) => {
                const isWinnerSlice = idx === validChosenIndex;
                const pathData = getSlicePath(idx, totalSlices, svgRadius);
                const color = SLICE_COLORS[idx % SLICE_COLORS.length];

                // Text angle position
                const midAngleRad = (idx + 0.5) * ((2 * Math.PI) / totalSlices) - Math.PI / 2;
                const textDistance = svgRadius * 0.65;
                const textX = svgRadius + textDistance * Math.cos(midAngleRad);
                const textY = svgRadius + textDistance * Math.sin(midAngleRad);
                const textRotationDeg = ((idx + 0.5) * sliceAngle);

                return (
                  <g key={grp.id}>
                    {/* Slice Polygon */}
                    <path
                      d={pathData}
                      fill={color}
                      stroke="#0f172a"
                      strokeWidth="2"
                      className="transition-opacity duration-300"
                    />

                    {/* Slice Text / Mystery Label */}
                    <text
                      x={textX}
                      y={textY}
                      fill="#ffffff"
                      fontSize={totalSlices > 20 ? '10' : totalSlices > 12 ? '12' : '14'}
                      fontWeight="bold"
                      textAnchor="middle"
                      dominantBaseline="central"
                      transform={`rotate(${textRotationDeg}, ${textX}, ${textY})`}
                      style={{
                        textShadow: '0px 1px 3px rgba(0,0,0,0.8)',
                      }}
                    >
                      {/*
                        STRICT CONSTRAINT REQ:
                        "make sure that group name of the choosen group is viewed any other names are not view before or after the spin"
                        Only reveal real group name on the winning slice once isFinished is true!
                        All other slices/states show "?" or "Group ?"
                      */}
                      {isFinished && isWinnerSlice ? grp.name : `?`}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Center Hub */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-slate-950 border-4 border-slate-800 shadow-2xl flex items-center justify-center z-10">
            {isSpinning ? (
              <RotateCw className="h-6 w-6 text-indigo-400 animate-spin" />
            ) : isFinished ? (
              <Trophy className="h-7 w-7 text-amber-400 animate-pulse" />
            ) : (
              <Users className="h-6 w-6 text-slate-400" />
            )}
          </div>

        </div>

      </div>

      {/* Result Card / Status Notification */}
      {isFinished ? (
        <div className="w-full bg-gradient-to-b from-indigo-950/60 to-slate-900 border-2 border-emerald-500/50 rounded-2xl p-6 text-center space-y-4 shadow-2xl animate-fade-in">
          
          <div className="h-12 w-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
            <CheckCircle2 className="h-7 w-7" />
          </div>

          <div className="space-y-1">
            <h3 className="text-xl font-extrabold text-white">
              Congratulations, {studentName}!
            </h3>
            <p className="text-xs text-slate-400">
              Your random group allocation is complete:
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
            <Lock className="h-3 w-3 text-emerald-400" />
            <span>Permanently Locked Group Assignment</span>
          </div>

          {/* Highlighted Chosen Group Card */}
          <div className="py-3 px-5 bg-slate-950 border border-emerald-500/40 rounded-xl inline-flex items-center gap-3 shadow-lg">
            {chosenGroup.avatarUrl ? (
              <img src={chosenGroup.avatarUrl} alt={chosenGroup.name} className="h-10 w-10 rounded-xl object-cover border border-slate-700" />
            ) : (
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
                <Users className="h-5 w-5" />
              </div>
            )}
            <div className="text-left">
              <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider block">
                Assigned Group
              </span>
              <span className="text-lg font-black text-white">
                {chosenGroup.name}
              </span>
            </div>
          </div>

          {onReset && (
            <div>
              <button
                onClick={onReset}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 transition cursor-pointer"
              >
                Register Another Student
              </button>
            </div>
          )}

        </div>
      ) : (
        <div className="text-center space-y-1">
          <p className="text-sm font-bold text-white flex items-center justify-center gap-2">
            <RotateCw className="h-4 w-4 text-indigo-400 animate-spin" />
            <span>Spinning wheel for {studentName}...</span>
          </p>
          <p className="text-xs text-slate-400">
            Selecting random group allocation...
          </p>
        </div>
      )}

    </div>
  );
};
