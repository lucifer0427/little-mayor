import { INITIAL_RIVALS } from './data';
import type { GameState } from './types';

const SAVE_KEY = 'little-mayor-save-v1';
const ENCYCLOPEDIA_KEY = 'little-mayor-encyclopedia-v1';

export function saveGameState(state: GameState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (state.phase === 'title') return;
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    window.localStorage.setItem(
      ENCYCLOPEDIA_KEY,
      JSON.stringify(state.unlockedEncyclopedia)
    );
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function loadSavedGameState(): GameState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || typeof parsed.day !== 'number' || !parsed.phase) {
      return null;
    }
    if (parsed.phase === 'title' || parsed.phase === 'result') {
      return null;
    }
    const rivals =
      Array.isArray(parsed.rivals) && parsed.rivals.length > 0
        ? parsed.rivals.map((rival) => {
            const fallback = INITIAL_RIVALS.find((r) => r.id === rival.id);
            return {
              ...rival,
              policies:
                Array.isArray(rival.policies) && rival.policies.length > 0
                  ? rival.policies
                  : [...(fallback?.policies ?? [])],
            };
          })
        : INITIAL_RIVALS.map((r) => ({ ...r, policies: [...r.policies] }));

    return {
      ...parsed,
      seenEvents: Array.isArray(parsed.seenEvents) ? parsed.seenEvents : [],
      rivals,
      actionLog: Array.isArray(parsed.actionLog) ? parsed.actionLog : [],
    };
  } catch {
    return null;
  }
}

export function clearSavedGameState(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
}

export function loadUnlockedEncyclopedia(): string[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return ['bulletin'];
    const raw = window.localStorage.getItem(ENCYCLOPEDIA_KEY);
    if (!raw) return ['bulletin'];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return ['bulletin'];
    const validIds = parsed.filter((id): id is string => typeof id === 'string');
    return Array.from(new Set(['bulletin', ...validIds]));
  } catch {
    return ['bulletin'];
  }
}
