import { describe, expect, it } from 'vitest';
import {
  applyPoliciesToSupport,
  applyStatDelta,
  assignBallotNumbers,
  calculateApproval,
  canVisitLandmark,
  createInitialGameState,
  generateElectionResults,
  simulateRivalsGrowth,
} from './engine';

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

  it('simulates rival approval growth within safe bounds', () => {
    const state = createInitialGameState();
    const next = simulateRivalsGrowth(state);
    for (let i = 0; i < next.rivals.length; i++) {
      expect(next.rivals[i].approval).toBeGreaterThanOrEqual(state.rivals[i].approval);
      expect(next.rivals[i].approval).toBeLessThanOrEqual(78);
    }
  });
});
