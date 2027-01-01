/** Between the page's own loading screen (door.ts, written into index.html) and the game. */
/** What is going on, in words the visitor sees (words.ts). */
export type DoorWord = 'core' | 'islands' | 'previews' | 'heroes' | 'pests' | 'level' | 'swarm' | 'code' | 'place' | 'paint' | 'unpack' | 'lamp';
export interface Door {
  /** resolves when everything the game needs to start has been fetched */ readonly core: Promise<void>;
  /** … and when all the rest has come too, or has been given up */ readonly all: Promise<void>;
  /** pictures by their path under public/ */ readonly files: Map<string, Blob>;
  /** How far the game has come with getting ready, 0..1, and what it does next. While the page is busy the bar creeps on towards `next`. Resolves once that has been drawn. */
  work(p: number, word: DoorWord, next?: number, name?: string): Promise<void>;
  /** The game is ready. Waits for what is still on its way (or for a visitor who does not want to), and resolves when the menu may come alive; the opening is played meanwhile. */
  open(): Promise<void>;
  /** Away with it at once: something went wrong, or a tool is at work. */ close(): void;
  readonly gone: boolean;
}
/** path, bytes unpacked, bytes over the line, kind; for islands their id */
export type DoorFile = [path: string, raw: number, wire: number, kind: DoorWord, level?: string];
declare global { interface Window { __door?: Door; __files?: DoorFile[]; __fonts?: [family: string, weight: string, url: string][] } }
