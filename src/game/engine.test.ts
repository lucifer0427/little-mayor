import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DAILY_RANDOM_EVENTS,
  ENCYCLOPEDIA_ENTRIES,
  INITIAL_RIVALS,
  LANDMARK_EVENTS,
} from './data';
import {
  applyPoliciesToSupport,
  applyStatDelta,
  assignBallotNumbers,
  calculateApproval,
  canVisitLandmark,
  createInitialGameState,
  generateElectionResults,
  pickDailyRandomEvent,
  pickLandmarkEvent,
  simulateRivalsGrowth,
} from './engine';
import {
  clearSavedGameState,
  loadSavedGameState,
  loadUnlockedEncyclopedia,
  saveGameState,
} from './storage';

describe('Little Mayor game engine', () => {
  it('calculates weighted approval and penalizes low integrity', () => {
    const normal = calculateApproval({ family: 50, elder: 50, youth: 50 }, 70);
    const lowIntegrity = calculateApproval({ family: 50, elder: 50, youth: 50 }, 20);
    const highIntegrity = calculateApproval({ family: 50, elder: 50, youth: 50 }, 90);

    expect(normal).toBe(50);
    expect(lowIntegrity).toBeLessThan(normal);
    expect(highIntegrity).toBeGreaterThan(normal);
  });

  it('clamps stats within safe bounds when applying delta', () => {
    const state = createInitialGameState();
    const updated = applyStatDelta(state, {
      family: 200,
      energy: -500,
      money: -999999,
      integrity: 100,
    });

    expect(updated.support.family).toBe(100);
    expect(updated.energy).toBe(0);
    expect(updated.money).toBe(0);
    expect(updated.integrity).toBe(100);
  });

  it('assigns unique ballot numbers 1, 2, 3 across player and rivals', () => {
    const state = createInitialGameState();
    const assigned = assignBallotNumbers(2, state.rivals);
    const numbers = [assigned.playerBallot, ...assigned.rivals.map((r) => r.ballotNumber)];

    expect(numbers.sort()).toEqual([1, 2, 3]);
  });

  it('generates election results summing exactly to totalVoters', () => {
    const state = createInitialGameState();
    const res = generateElectionResults(state);
    const sum =
      res.playerVotes +
      res.invalidVotes +
      res.rivals.reduce((acc, r) => acc + r.votes, 0);

    expect(sum).toBe(res.totalVoters);
  });

  it('prevents visiting a landmark twice in the same day or without enough energy', () => {
    const state = createInitialGameState();
    const first = canVisitLandmark(state, 'market', 15, 2500);
    expect(first.ok).toBe(true);

    const visitedState = { ...state, visitedToday: ['market' as const] };
    expect(canVisitLandmark(visitedState, 'market', 15, 2500).ok).toBe(false);

    const tiredState = { ...state, energy: 5 };
    expect(canVisitLandmark(tiredState, 'market', 15, 2500).ok).toBe(false);
  });

  it('applies hero and selected policies bonus to voter support', () => {
    const support = applyPoliciesToSupport('hero-blue', [
      'policy-playground',
      'policy-sidewalk',
      'policy-bike',
    ]);
    expect(support.family).toBeGreaterThan(support.elder);
    expect(support.youth).toBeGreaterThan(26);
  });

  it('simulates rival approval growth within safe bounds and logs named actions', () => {
    const state = createInitialGameState();
    const next = simulateRivalsGrowth(state);
    for (let i = 0; i < next.rivals.length; i++) {
      expect(next.rivals[i].approval).toBeGreaterThanOrEqual(10);
      expect(next.rivals[i].approval).toBeLessThanOrEqual(75);
      expect(next.rivals[i].approval).toBeGreaterThanOrEqual(state.rivals[i].approval);
      expect(next.rivals[i].recentAction).toBeTruthy();
    }
    expect(next.actionLog.length).toBeGreaterThan(state.actionLog.length);
    expect(next.actionLog[0]).toMatch(/^📰 /);
    expect(next.actionLog.length).toBeLessThanOrEqual(8);
  });

  it('caps actionLog at 8 entries when simulateRivalsGrowth runs on a full log', () => {
    const state = {
      ...createInitialGameState(),
      actionLog: ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7'],
    };
    const next = simulateRivalsGrowth(state);
    expect(next.actionLog).toHaveLength(8);
    expect(next.actionLog[0]).toMatch(/^📰 /);
    expect(next.actionLog[1]).toMatch(/^📰 /);
  });

  it('picks 6 distinct daily random events for days 1..6 and avoids seenEvents', () => {
    const ids = [1, 2, 3, 4, 5, 6].map((day) => pickDailyRandomEvent(day).id);
    expect(new Set(ids).size).toBe(6);

    const allExceptOne = DAILY_RANDOM_EVENTS.slice(0, -1).map((e) => e.id);
    const remaining = pickDailyRandomEvent(1, allExceptOne);
    expect(remaining.id).toBe(DAILY_RANDOM_EVENTS[DAILY_RANDOM_EVENTS.length - 1].id);

    const allIds = DAILY_RANDOM_EVENTS.map((e) => e.id);
    const fallback = pickDailyRandomEvent(2, allIds);
    expect(allIds).toContain(fallback.id);
  });

  it('provides >= 2 prefixed events per landmark and respects seenEvents', () => {
    const landmarks = ['temple', 'school', 'tv', 'station', 'nightmarket'] as const;
    for (const lm of landmarks) {
      const events = LANDMARK_EVENTS[lm];
      expect(events.length).toBeGreaterThanOrEqual(2);
      for (const evt of events) {
        expect(evt.id.startsWith(lm)).toBe(true);
      }

      const seenAllButLast = events.slice(0, -1).map((e) => e.id);
      const picked = pickLandmarkEvent(lm, seenAllButLast);
      expect(picked.id).toBe(events[events.length - 1].id);

      const allIds = events.map((e) => e.id);
      const fallback = pickLandmarkEvent(lm, allIds);
      expect(allIds).toContain(fallback.id);
    }
  });

  it('gives each rival 3 concrete policies', () => {
    expect(INITIAL_RIVALS.length).toBe(2);
    for (const rival of INITIAL_RIVALS) {
      expect(rival.policies).toHaveLength(3);
      for (const policy of rival.policies) {
        expect(policy.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('contains at least 10 unique, non-empty encyclopedia entries', () => {
    expect(ENCYCLOPEDIA_ENTRIES.length).toBeGreaterThanOrEqual(10);
    const ids = new Set(ENCYCLOPEDIA_ENTRIES.map((e) => e.id));
    expect(ids.size).toBe(ENCYCLOPEDIA_ENTRIES.length);
    for (const entry of ENCYCLOPEDIA_ENTRIES) {
      expect(entry.title.trim().length).toBeGreaterThan(0);
      expect(entry.icon.trim().length).toBeGreaterThan(0);
      expect(entry.summary.trim().length).toBeGreaterThan(0);
      expect(entry.detail.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('Little Mayor storage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubLocalStorage() {
    const store = new Map<string, string>();
    const localStorageMock = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
    };
    vi.stubGlobal('window', { localStorage: localStorageMock });
    return localStorageMock;
  }

  it('round-trips active game state and encyclopedia unlocks, and clears cleanly', () => {
    stubLocalStorage();
    const state = {
      ...createInitialGameState(),
      phase: 'map' as const,
      day: 3,
      seenEvents: ['evt-bribe', 'school-gate-1'],
      unlockedEncyclopedia: ['bulletin', 'draw', 'debate'],
    };

    saveGameState(state);
    const loaded = loadSavedGameState();
    expect(loaded).not.toBeNull();
    expect(loaded?.day).toBe(3);
    expect(loaded?.seenEvents).toEqual(['evt-bribe', 'school-gate-1']);
    expect(loadUnlockedEncyclopedia()).toEqual(['bulletin', 'draw', 'debate']);

    clearSavedGameState();
    expect(loadSavedGameState()).toBeNull();
  });

  it('ignores title and result phases on save/load', () => {
    const ls = stubLocalStorage();

    const titleState = createInitialGameState();
    saveGameState(titleState);
    expect(loadSavedGameState()).toBeNull();

    const resultState = { ...titleState, phase: 'result' as const };
    ls.setItem('little-mayor-save-v1', JSON.stringify(resultState));
    expect(loadSavedGameState()).toBeNull();
  });

  it('defaults seenEvents and rival policies when loading legacy save JSON', () => {
    const ls = stubLocalStorage();
    const legacyState = {
      ...createInitialGameState(),
      phase: 'map',
      rivals: INITIAL_RIVALS.map(({ policies: _p, ...rest }) => rest),
    };
    delete (legacyState as { seenEvents?: string[] }).seenEvents;
    ls.setItem('little-mayor-save-v1', JSON.stringify(legacyState));

    const loaded = loadSavedGameState();
    expect(loaded).not.toBeNull();
    expect(loaded?.seenEvents).toEqual([]);
    expect(loaded?.rivals[0].policies).toHaveLength(3);
    expect(loaded?.rivals[1].policies).toHaveLength(3);
  });

  it('falls back to ["bulletin"] when encyclopedia storage is empty or unavailable', () => {
    expect(loadUnlockedEncyclopedia()).toEqual(['bulletin']);
    stubLocalStorage();
    expect(loadUnlockedEncyclopedia()).toEqual(['bulletin']);
  });

  it('returns null on corrupted JSON in loadSavedGameState without throwing', () => {
    const ls = stubLocalStorage();
    ls.setItem('little-mayor-save-v1', '{not valid json');
    expect(loadSavedGameState()).toBeNull();
  });

  it('defaults missing actionLog and empty rivals array on legacy saves', () => {
    const ls = stubLocalStorage();
    const legacyState = {
      ...createInitialGameState(),
      phase: 'map',
      rivals: [],
    };
    delete (legacyState as { actionLog?: string[] }).actionLog;
    ls.setItem('little-mayor-save-v1', JSON.stringify(legacyState));

    const loaded = loadSavedGameState();
    expect(loaded).not.toBeNull();
    expect(loaded?.actionLog).toEqual([]);
    expect(loaded?.rivals).toHaveLength(INITIAL_RIVALS.length);
    expect(loaded?.rivals[0].policies).toHaveLength(3);
  });

  it('safely no-ops and returns null when window is undefined', () => {
    vi.stubGlobal('window', undefined);
    const state = { ...createInitialGameState(), phase: 'map' as const };
    expect(() => saveGameState(state)).not.toThrow();
    expect(loadSavedGameState()).toBeNull();
    expect(() => clearSavedGameState()).not.toThrow();
  });

  it('sanitizes encyclopedia storage for invalid JSON, non-arrays, non-strings, and missing bulletin', () => {
    const ls = stubLocalStorage();

    ls.setItem('little-mayor-encyclopedia-v1', '{bad json');
    expect(loadUnlockedEncyclopedia()).toEqual(['bulletin']);

    ls.setItem('little-mayor-encyclopedia-v1', '{}');
    expect(loadUnlockedEncyclopedia()).toEqual(['bulletin']);

    ls.setItem('little-mayor-encyclopedia-v1', '[]');
    expect(loadUnlockedEncyclopedia()).toEqual(['bulletin']);

    ls.setItem(
      'little-mayor-encyclopedia-v1',
      JSON.stringify(['draw', 123, null, 'debate', 'draw'])
    );
    expect(loadUnlockedEncyclopedia()).toEqual(['bulletin', 'draw', 'debate']);
  });
});
