import { think, type Board, type Side } from "./engine";

export interface Request {
  b: Board;
  s: Side;
  d: number;
  t: number;
}

onmessage = (e: MessageEvent<Request>) => {
  const { b, s, d, t } = e.data;
  postMessage(think(b, s, d, t * 1000));
};
