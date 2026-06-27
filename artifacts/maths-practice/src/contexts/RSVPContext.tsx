import { createContext, useContext, useState } from "react";

export interface RSVPSettings {
  enabled:          boolean;
  wpm:              number;
  chunkSize:        number;
  introEnabled:     boolean;
  introDuration:    number;   // seconds
  setEnabled:         (v: boolean) => void;
  setWpm:             (v: number)  => void;
  setChunkSize:       (v: number)  => void;
  setIntroEnabled:    (v: boolean) => void;
  setIntroDuration:   (v: number)  => void;
}

const RSVPContext = createContext<RSVPSettings>({
  enabled:        true,
  wpm:            220,
  chunkSize:      1,
  introEnabled:   true,
  introDuration:  45,
  setEnabled:        () => {},
  setWpm:            () => {},
  setChunkSize:      () => {},
  setIntroEnabled:   () => {},
  setIntroDuration:  () => {},
});

export function RSVPProvider({ children }: { children: React.ReactNode }) {
  const [enabled,        setEnabled]        = useState(true);
  const [wpm,            setWpm]            = useState(220);
  const [chunkSize,      setChunkSize]      = useState(1);
  const [introEnabled,   setIntroEnabled]   = useState(true);
  const [introDuration,  setIntroDuration]  = useState(45);

  return (
    <RSVPContext.Provider value={{
      enabled, wpm, chunkSize, introEnabled, introDuration,
      setEnabled, setWpm, setChunkSize, setIntroEnabled, setIntroDuration,
    }}>
      {children}
    </RSVPContext.Provider>
  );
}

export const useRSVP = () => useContext(RSVPContext);
