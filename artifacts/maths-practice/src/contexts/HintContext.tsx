import { createContext, useContext } from "react";

export const HintContext = createContext<boolean>(false);
export function useHint(): boolean { return useContext(HintContext); }
