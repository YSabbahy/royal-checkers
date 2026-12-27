import type { Theme } from "./themes";

export interface UI {
  theme(t: Theme): void;
  status(text: string, color: string): void;
  counts(c: number[]): void;
  evalBar(share: number, label: string): void;
  stats(text: string): void;
  banner(result: number | null, t?: Theme): void;
}
export type Game = ReturnType<typeof import("./game").createGame>;
