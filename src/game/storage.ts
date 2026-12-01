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
    return parsed;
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
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : ['bulletin'];
  } catch {
    return ['bulletin'];
  }
}
