// ─── RSVP Settings Context ────────────────────────────────────────────────────
// Global store for RSVP display preferences.
// All RSVP instances read from here so one settings panel controls everything.

import { createContext, useContext, useState } from "react";

export interface RSVPSettings {
  enabled:    boolean;
  wpm:        number;
  chunkSize:  number;
  setEnabled:   (v: boolean) => void;
  setWpm:       (v: number)  => void;
  setChunkSize: (v: number)  => void;
}

const RSVPContext = createContext<RSVPSettings>({
  enabled:      true,
  wpm:          220,
  chunkSize:    1,
  setEnabled:   () => {},
  setWpm:       () => {},
  setChunkSize: () => {},
});

export function RSVPProvider({ children }: { children: React.ReactNode }) {
  const [enabled,   setEnabled]   = useState(true);
  const [wpm,       setWpm]       = useState(220);
  const [chunkSize, setChunkSize] = useState(1);

  return (
    <RSVPContext.Provider value={{ enabled, wpm, chunkSize, setEnabled, setWpm, setChunkSize }}>
      {children}
    </RSVPContext.Provider>
  );
}

export const useRSVP = () => useContext(RSVPContext);
