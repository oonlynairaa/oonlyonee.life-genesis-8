import { createContext, useContext, useState } from "react";

export type PivotAlign = "left" | "center";

export interface RSVPSettings {
  enabled:          boolean;
  wpm:              number;
  chunkSize:        number;
  introEnabled:     boolean;   // the full typed passage ("wall of text")
  flashEnabled:     boolean;   // the rapid word-by-word RSVP flash
  introDuration:    number;   // seconds
  pivotAlign:       PivotAlign;
  setEnabled:         (v: boolean) => void;
  setWpm:             (v: number)  => void;
  setChunkSize:       (v: number)  => void;
  setIntroEnabled:    (v: boolean) => void;
  setFlashEnabled:    (v: boolean) => void;
  setIntroDuration:   (v: number)  => void;
  setPivotAlign:      (v: PivotAlign) => void;
}

const load = <T,>(key: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback; }
  catch { return fallback; }
};

const RSVPContext = createContext<RSVPSettings>({
  enabled:        true,
  wpm:            220,
  chunkSize:      1,
  introEnabled:   true,
  flashEnabled:   true,
  introDuration:  45,
  pivotAlign:     "left",
  setEnabled:        () => {},
  setWpm:            () => {},
  setChunkSize:      () => {},
  setIntroEnabled:   () => {},
  setFlashEnabled:   () => {},
  setIntroDuration:  () => {},
  setPivotAlign:     () => {},
});

export function RSVPProvider({ children }: { children: React.ReactNode }) {
  const [enabled,        setEnabled]        = useState(true);
  const [wpm,            setWpm]            = useState(220);
  const [chunkSize,      setChunkSize]      = useState(1);
  const [introEnabled,   setIntroEnabledState] = useState<boolean>(() => load("petra-rsvp-intro", true));
  const [flashEnabled,   setFlashEnabledState] = useState<boolean>(() => load("petra-rsvp-flash", true));
  const [introDuration,  setIntroDuration]  = useState(45);
  const [pivotAlign,     setPivotAlignState] = useState<PivotAlign>(() => load("petra-rsvp-pivot", "left"));

  const setPivotAlign = (v: PivotAlign) => {
    setPivotAlignState(v);
    localStorage.setItem("petra-rsvp-pivot", JSON.stringify(v));
  };
  // At least one of intro / flash must stay on, otherwise there's nothing to show.
  const setIntroEnabled = (v: boolean) => {
    const next = v;
    setIntroEnabledState(next);
    localStorage.setItem("petra-rsvp-intro", JSON.stringify(next));
    if (!next && !flashEnabled) { setFlashEnabledState(true); localStorage.setItem("petra-rsvp-flash", "true"); }
  };
  const setFlashEnabled = (v: boolean) => {
    const next = v;
    setFlashEnabledState(next);
    localStorage.setItem("petra-rsvp-flash", JSON.stringify(next));
    if (!next && !introEnabled) { setIntroEnabledState(true); localStorage.setItem("petra-rsvp-intro", "true"); }
  };

  return (
    <RSVPContext.Provider value={{
      enabled, wpm, chunkSize, introEnabled, flashEnabled, introDuration, pivotAlign,
      setEnabled, setWpm, setChunkSize, setIntroEnabled, setFlashEnabled, setIntroDuration, setPivotAlign,
    }}>
      {children}
    </RSVPContext.Provider>
  );
}

export const useRSVP = () => useContext(RSVPContext);
