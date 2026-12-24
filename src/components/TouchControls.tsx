import React, { useRef, useState } from 'react';
import { Sparkles, Hand, Car, Zap, ArrowUp } from 'lucide-react';

interface TouchControlsProps {
  onMove: (x: number, y: number) => void;
  onCameraDelta: (dx: number, dy: number) => void;
  onCleanChange: (active: boolean) => void;
  onBoostChange: (active: boolean) => void;
  onInteract: () => void;
  onJump: () => void;
  onToggleVehicle: () => void;
  inVehicle: boolean;
  hasVehicle: boolean;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onMove,
  onCameraDelta,
  onCleanChange,
  onBoostChange,
  onInteract,
  onJump,
  onToggleVehicle,
  inVehicle,
  hasVehicle,
}) => {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const joyTouchId = useRef<number | null>(null);
  const joyOrigin = useRef({ x: 0, y: 0 });
  const camTouchId = useRef<number | null>(null);
  const camLast = useRef({ x: 0, y: 0 });

  const maxRadius = 46;

  const handleJoyStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    const t = e.changedTouches[0];
    if (!t) return;
    joyTouchId.current = t.identifier;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    joyOrigin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoy(t.clientX, t.clientY);
  };

  const handleJoyMove = (e: React.TouchEvent) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchId.current) {
        updateJoy(t.clientX, t.clientY);
      }
    }
  };

  const handleJoyEnd = (e: React.TouchEvent) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchId.current) {
        joyTouchId.current = null;
        setKnob({ x: 0, y: 0 });
        onMove(0, 0);
      }
    }
  };

  const updateJoy = (cx: number, cy: number) => {
    let dx = cx - joyOrigin.current.x;
    let dy = cy - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxRadius, dy / maxRadius);
  };

  const handleCamStart = (e: React.TouchEvent) => {
    if (camTouchId.current !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    camTouchId.current = t.identifier;
    camLast.current = { x: t.clientX, y: t.clientY };
  };

  const handleCamMove = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === camTouchId.current) {
        const dx = t.clientX - camLast.current.x;
        const dy = t.clientY - camLast.current.y;
        camLast.current = { x: t.clientX, y: t.clientY };
        onCameraDelta(dx * 1.55, dy * 1.55);
      }
    }
  };

  const handleCamEnd = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === camTouchId.current) {
        camTouchId.current = null;
      }
    }
  };

  return (
    <div className="absolute inset-0 z-10 pointer-events-none select-none">
      {/* Right-half invisible touch 360° camera look zone */}
      <div
        className="absolute top-16 right-0 bottom-0 left-1/2 pointer-events-auto touch-none"
        onTouchStart={handleCamStart}
        onTouchMove={handleCamMove}
        onTouchEnd={handleCamEnd}
        onTouchCancel={handleCamEnd}
      />

      {/* Left virtual joystick */}
      <div
        className="absolute bottom-6 left-6 w-32 h-32 rounded-full bg-[#0b111d]/75 border border-slate-500/40 flex items-center justify-center pointer-events-auto touch-none"
        onTouchStart={handleJoyStart}
        onTouchMove={handleJoyMove}
        onTouchEnd={handleJoyEnd}
        onTouchCancel={handleJoyEnd}
      >
        <div
          className="w-14 h-14 rounded-full bg-amber-500/90 border-2 border-amber-200 shadow-lg"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* Right-side action buttons */}
      <div className="absolute bottom-6 right-6 flex items-end gap-3 pointer-events-auto">
        <div className="flex flex-col gap-3">
          {hasVehicle && (
            <button
              onTouchStart={(e) => {
                e.stopPropagation();
                onToggleVehicle();
              }}
              className={`w-14 h-14 rounded-full flex flex-col items-center justify-center border text-[10px] font-bold ${
                inVehicle
                  ? 'bg-sky-500 text-slate-950 border-sky-200'
                  : 'bg-[#0b111d]/85 text-slate-100 border-slate-600'
              }`}
            >
              <Car className="w-5 h-5" />
              <span>ROVER</span>
            </button>
          )}

          <button
            onTouchStart={(e) => {
              e.stopPropagation();
              onBoostChange(true);
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              onBoostChange(false);
            }}
            onTouchCancel={() => onBoostChange(false)}
            className="w-14 h-14 rounded-full bg-[#0b111d]/85 active:bg-sky-500 active:text-slate-950 border border-slate-600 flex flex-col items-center justify-center text-[10px] font-bold text-slate-100"
          >
            <Zap className="w-5 h-5 text-sky-400" />
            <span>TEZ</span>
          </button>
        </div>

        <div className="flex flex-col gap-3 items-center">
          {!inVehicle && (
            <button
              onTouchStart={(e) => {
                e.stopPropagation();
                onJump();
              }}
              className="w-14 h-14 rounded-full bg-[#0b111d]/85 active:bg-amber-400 active:text-slate-950 border border-slate-600 flex flex-col items-center justify-center text-[10px] font-bold text-amber-300"
            >
              <ArrowUp className="w-5 h-5" />
              <span>SAKRASH</span>
            </button>
          )}

          <button
            onTouchStart={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            className="w-14 h-14 rounded-full bg-emerald-600/90 active:bg-emerald-400 border border-emerald-300 flex flex-col items-center justify-center text-[10px] font-bold text-white"
          >
            <Hand className="w-5 h-5" />
            <span>E</span>
          </button>

          <button
            onTouchStart={(e) => {
              e.stopPropagation();
              onCleanChange(true);
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              onCleanChange(false);
            }}
            onTouchCancel={() => onCleanChange(false)}
            className="w-20 h-20 rounded-full bg-amber-500/95 active:bg-amber-300 border-2 border-amber-200 flex flex-col items-center justify-center text-xs font-display font-bold text-slate-950 shadow-lg"
          >
            <Sparkles className="w-6 h-6" />
            <span>TOZALA</span>
          </button>
        </div>
      </div>
    </div>
  );
};
