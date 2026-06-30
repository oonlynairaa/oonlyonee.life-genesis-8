// ═══════════════════════════════════════════════════════════════════════════
// MODULE: Music — ambient sound generator using Web Audio API
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, Volume2 } from "lucide-react";

type PresetId = "focus" | "sleep" | "rain" | "space";

interface Preset {
  id:          PresetId;
  label:       string;
  description: string;
  colorClass:  string;
  build:       (ctx: AudioContext, master: GainNode) => (() => void);
}

function makeNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const len = 2 * ctx.sampleRate;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function noiseSource(ctx: AudioContext): AudioBufferSourceNode {
  const src = ctx.createBufferSource();
  src.buffer = makeNoiseBuffer(ctx);
  src.loop = true;
  return src;
}

function osc(ctx: AudioContext, freq: number, type: OscillatorType = "sine"): OscillatorNode {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  return o;
}

function gain(ctx: AudioContext, val: number): GainNode {
  const g = ctx.createGain();
  g.gain.value = val;
  return g;
}

function bpf(ctx: AudioContext, freq: number, q: number): BiquadFilterNode {
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

function lpf(ctx: AudioContext, freq: number): BiquadFilterNode {
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = freq;
  return f;
}

const PRESETS: Preset[] = [
  {
    id: "focus",
    label: "Focus",
    description: "Brown noise · 40 Hz presence",
    colorClass: "text-violet-400 border-violet-400/30 bg-violet-400/10",
    build(ctx, master) {
      const filt = lpf(ctx, 200);
      const g    = gain(ctx, 0.65);
      const src  = noiseSource(ctx);
      src.connect(filt); filt.connect(g); g.connect(master);
      src.start();

      const sub  = osc(ctx, 40);
      const subG = gain(ctx, 0.055);
      sub.connect(subG); subG.connect(master);
      sub.start();

      return () => {
        [src, sub].forEach(n => { try { n.stop(); n.disconnect(); } catch {} });
      };
    },
  },
  {
    id: "sleep",
    label: "Sleep",
    description: "Deep drone · slow breath pulse",
    colorClass: "text-blue-400 border-blue-400/30 bg-blue-400/10",
    build(ctx, master) {
      const filt = lpf(ctx, 90);
      const g    = gain(ctx, 0.45);
      const src  = noiseSource(ctx);
      src.connect(filt); filt.connect(g); g.connect(master);
      src.start();

      const drone  = osc(ctx, 55);
      const droneG = gain(ctx, 0.1);
      drone.connect(droneG); droneG.connect(master);
      drone.start();

      const lfo  = osc(ctx, 0.09);
      const lfoG = gain(ctx, 0.07);
      lfo.connect(lfoG); lfoG.connect(master.gain);
      lfo.start();

      return () => {
        [src, drone, lfo].forEach(n => { try { n.stop(); n.disconnect(); } catch {} });
      };
    },
  },
  {
    id: "rain",
    label: "Rain",
    description: "Band-pass noise · natural patter",
    colorClass: "text-cyan-400 border-cyan-400/30 bg-cyan-400/10",
    build(ctx, master) {
      const src = noiseSource(ctx);
      const hp  = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 400;
      const bp  = bpf(ctx, 1400, 0.35);
      const g   = gain(ctx, 0.85);
      src.connect(hp); hp.connect(bp); bp.connect(g); g.connect(master);
      src.start();

      const src2 = noiseSource(ctx);
      const bp2  = bpf(ctx, 3200, 0.5);
      const g2   = gain(ctx, 0.18);
      src2.connect(bp2); bp2.connect(g2); g2.connect(master);
      src2.start();

      return () => {
        [src, src2].forEach(n => { try { n.stop(); n.disconnect(); } catch {} });
      };
    },
  },
  {
    id: "space",
    label: "Space",
    description: "Harmonic fifths · slow shimmer",
    colorClass: "text-amber-400 border-amber-400/30 bg-amber-400/10",
    build(ctx, master) {
      const freqs   = [55, 82.5, 110, 165, 220, 330];
      const detunes = [0, 4, -3, 6, -2, 2];
      const lfos: OscillatorNode[] = [];
      const oscs: OscillatorNode[] = [];

      freqs.forEach((f, i) => {
        const o  = osc(ctx, f);
        o.detune.value = detunes[i];
        const g_ = gain(ctx, 0.07);
        const l  = osc(ctx, 0.05 + i * 0.018);
        const lg = gain(ctx, 0.028);
        l.connect(lg); lg.connect(g_.gain);
        l.start();
        o.connect(g_); g_.connect(master);
        o.start();
        oscs.push(o); lfos.push(l);
      });

      return () => {
        [...oscs, ...lfos].forEach(n => { try { n.stop(); n.disconnect(); } catch {} });
      };
    },
  },
];

function WaveRings({ playing, colorClass }: { playing: boolean; colorClass: string }) {
  const borderColor = colorClass.split(" ").find(c => c.startsWith("border-")) ?? "border-white/20";
  const bgColor     = colorClass.split(" ").find(c => c.startsWith("bg-"))     ?? "bg-white/10";
  return (
    <div className="relative w-40 h-40 flex items-center justify-center">
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          className={`absolute rounded-full border ${borderColor}`}
          animate={playing
            ? { scale: [1, 1.2 + i * 0.14, 1], opacity: [0.18, 0.38 - i * 0.06, 0.18] }
            : { scale: 1,  opacity: 0.07 }}
          transition={{ duration: 2.4 + i * 0.9, repeat: Infinity, ease: "easeInOut", delay: i * 0.55 }}
          initial={false}
          style={{ width: 60 + i * 28, height: 60 + i * 28 }}
        />
      ))}
      <motion.div
        className={`w-14 h-14 rounded-full ${bgColor}`}
        animate={playing ? { scale: [1, 1.1, 1], opacity: [0.5, 0.85, 0.5] } : { scale: 1, opacity: 0.25 }}
        transition={{ duration: 1.9, repeat: Infinity, ease: "easeInOut" }}
        initial={false}
      />
    </div>
  );
}

export function ModuleMusic() {
  const [preset,  setPreset]  = useState<PresetId>("focus");
  const [playing, setPlaying] = useState(false);
  const [volume,  setVolume]  = useState(0.5);

  const ctxRef    = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const stopRef   = useRef<(() => void) | null>(null);

  const active = PRESETS.find(p => p.id === preset)!;

  const stopAudio = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
  }, []);

  const startAudio = useCallback((p: Preset, vol: number) => {
    if (!ctxRef.current || ctxRef.current.state === "closed") {
      ctxRef.current = new AudioContext();
    }
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") ctx.resume();

    const master = ctx.createGain();
    master.gain.value = vol;
    master.connect(ctx.destination);
    masterRef.current = master;
    stopRef.current = p.build(ctx, master);
  }, []);

  const toggle = () => {
    if (playing) {
      stopAudio();
      setPlaying(false);
    } else {
      startAudio(active, volume);
      setPlaying(true);
    }
  };

  useEffect(() => {
    if (playing) {
      stopAudio();
      startAudio(PRESETS.find(p => p.id === preset)!, volume);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);

  useEffect(() => {
    if (masterRef.current) {
      const ctx = masterRef.current.context as AudioContext;
      masterRef.current.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
    }
  }, [volume]);

  useEffect(() => {
    return () => {
      stopAudio();
      ctxRef.current?.close().catch(() => {});
    };
  }, [stopAudio]);

  return (
    <div className="min-h-full flex flex-col items-center justify-center py-16 px-6 gap-8">

      <WaveRings playing={playing} colorClass={active.colorClass} />

      {/* Preset tabs */}
      <div className="flex gap-1.5 bg-background/60 backdrop-blur-xl border border-white/[0.06] rounded-full px-2 py-1.5 shadow-[0_4px_24px_rgba(0,0,0,0.3)]">
        {PRESETS.map(p => (
          <button
            key={p.id}
            onClick={() => setPreset(p.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-mono transition-all duration-200 ${
              preset === p.id
                ? `${p.colorClass} font-semibold border`
                : "text-muted-foreground/40 hover:text-muted-foreground/70"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={preset}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.18 }}
          className="text-[10px] font-mono text-muted-foreground/35 tracking-wide"
        >
          {active.description}
        </motion.p>
      </AnimatePresence>

      <div className="flex items-center gap-6">
        <button
          onClick={toggle}
          className={`w-13 h-13 w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 ${
            playing
              ? `bg-white/10 shadow-lg ${active.colorClass.split(" ").find(c => c.startsWith("text-"))}`
              : "bg-white/5 text-muted-foreground/35 hover:bg-white/8 hover:text-muted-foreground/60"
          }`}
          aria-label={playing ? "Pause" : "Play"}
        >
          {playing
            ? <Pause className="w-5 h-5 fill-current" />
            : <Play  className="w-5 h-5 fill-current ml-0.5" />}
        </button>

        <div className="flex items-center gap-2.5">
          <Volume2 className="w-3.5 h-3.5 text-muted-foreground/30 flex-shrink-0" />
          <input
            type="range"
            min={0} max={1} step={0.01}
            value={volume}
            onChange={e => setVolume(Number(e.target.value))}
            className="w-28 h-1 appearance-none rounded-full bg-white/10 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white/60 [&::-webkit-slider-thumb]:cursor-pointer"
          />
        </div>
      </div>

      {/* Coming soon */}
      <div className="flex flex-col items-center gap-2 max-w-xs text-center">
        <span className="text-[9px] font-mono uppercase tracking-[0.28em] text-muted-foreground/25 border border-muted-foreground/12 px-3 py-1 rounded-full">
          Coming soon
        </span>
        <p className="text-[10px] font-mono text-muted-foreground/35 leading-relaxed">
          Clip favourite moments from videos or tracks — saved as <span className="text-muted-foreground/55">stims</span>. Slow down or speed up playback, and shift pitch on the fly.
        </p>
      </div>
    </div>
  );
}
