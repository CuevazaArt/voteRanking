// Los votos del modo práctica: se guardan solo en este navegador.
import type { PracticeVote } from "./vote";

const KEY = "vr-practice-votes";
const EVENT = "vr-practice-change";

type Saved = Record<string, { season: number | null; votes: PracticeVote[] }>;

function readAll(): Saved {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Saved;
  } catch {
    return {};
  }
}

const id = (galaxy: string, topic: string) => `${galaxy}/${topic}`;

/** Los votos de práctica de un tema en la temporada que corre. Al cambiar
 * la temporada se empieza de cero, igual que en la cadena. */
export function readPractice(galaxy: string, topic: string, season: number | null): PracticeVote[] {
  const saved = readAll()[id(galaxy, topic)];
  return saved && saved.season === season && Array.isArray(saved.votes) ? saved.votes : [];
}

/** Todos los temas con votos de práctica guardados, para la página "Mis votos". */
export function allPractice(): { galaxy: string; topic: string; season: number | null; votes: PracticeVote[] }[] {
  return Object.entries(readAll()).flatMap(([key, saved]) => {
    const cut = key.indexOf("/");
    if (cut <= 0 || !saved || !Array.isArray(saved.votes) || !saved.votes.length) return [];
    return [{ galaxy: key.slice(0, cut), topic: key.slice(cut + 1), season: saved.season ?? null, votes: saved.votes }];
  });
}

export function writePractice(galaxy: string, topic: string, season: number | null, votes: PracticeVote[]) {
  try {
    const all = readAll();
    all[id(galaxy, topic)] = { season, votes };
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Sin almacenamiento: los votos de práctica duran lo que dure la página.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function clearPractice() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nada que borrar.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function onPracticeChange(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}
