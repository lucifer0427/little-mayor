import {
  DAILY_RANDOM_EVENTS,
  HERO_PRESETS,
  INITIAL_RIVALS,
  LANDMARK_EVENTS,
  POLICY_ITEMS,
  RIVAL_CAMPAIGN_ACTIONS,
} from './data';
import type {
  ElectionEvent,
  ElectionResultData,
  GameState,
  LandmarkId,
  StatDelta,
  VoterSupport,
} from './types';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function calculateApproval(support: VoterSupport, integrity: number): number {
  const base = support.family * 0.36 + support.elder * 0.34 + support.youth * 0.3;
  // 誠信度低於 40 時會有信任扣分，高於 80 有加分
  const integrityFactor = integrity < 40 ? -(40 - integrity) * 0.25 : integrity >= 80 ? 3 : 0;
  return clamp(base + integrityFactor, 5, 92);
}

export function createInitialGameState(): GameState {
  return {
    phase: 'title',
    day: 1,
    maxDays: 6,
    ap: 2,
    maxAp: 2,
    heroId: HERO_PRESETS[0].id,
    playerName: HERO_PRESETS[0].defaultName,
    ballotNumber: 1,
    selectedPolicies: ['policy-playground', 'policy-elder-bus', 'policy-bike'],
    support: { family: 28, elder: 28, youth: 28 },
    energy: 100,
    money: 20000,
    integrity: 75,
    rivals: INITIAL_RIVALS.map((r) => ({ ...r, policies: [...r.policies] })),
    visitedToday: [],
    seenEvents: [],
    activeLandmark: null,
    activeEvent: null,
    unlockedEncyclopedia: ['bulletin'],
    eveSpeechBonus: 0,
    playerVotedValidly: true,
    result: null,
    actionLog: ['歡迎來到「寶島幸福市」！準備好展開你的市長選戰了嗎？'],
  };
}

export function applyPoliciesToSupport(
  heroId: string,
  policyIds: string[]
): VoterSupport {
  const support: VoterSupport = { family: 26, elder: 26, youth: 26 };
  const hero = HERO_PRESETS.find((h) => h.id === heroId);
  if (hero) {
    support[hero.bonusGroup] += 6;
  }
  for (const pid of policyIds) {
    const policy = POLICY_ITEMS.find((p) => p.id === pid);
    if (policy) {
      support[policy.targetGroup] += policy.bonusPoints;
    }
  }
  return {
    family: clamp(support.family, 0, 100),
    elder: clamp(support.elder, 0, 100),
    youth: clamp(support.youth, 0, 100),
  };
}

export function applyStatDelta(state: GameState, delta: StatDelta): GameState {
  const nextSupport: VoterSupport = {
    family: clamp(state.support.family + (delta.family ?? 0), 5, 100),
    elder: clamp(state.support.elder + (delta.elder ?? 0), 5, 100),
    youth: clamp(state.support.youth + (delta.youth ?? 0), 5, 100),
  };

  return {
    ...state,
    support: nextSupport,
    energy: clamp(state.energy + (delta.energy ?? 0), 0, 100),
    money: Math.max(0, state.money + (delta.money ?? 0)),
    integrity: clamp(state.integrity + (delta.integrity ?? 0), 0, 100),
  };
}

export function unlockEncyclopedia(state: GameState, entryId?: string): GameState {
  if (!entryId || state.unlockedEncyclopedia.includes(entryId)) {
    return state;
  }
  return {
    ...state,
    unlockedEncyclopedia: [...state.unlockedEncyclopedia, entryId],
  };
}

export function simulateRivalsGrowth(state: GameState): GameState {
  const headlines: string[] = [];

  const updatedRivals = state.rivals.map((rival) => {
    const actions = RIVAL_CAMPAIGN_ACTIONS[rival.id] ?? [];
    const candidates =
      actions.length > 1 && rival.recentAction
        ? actions.filter((a) => a.headline !== rival.recentAction)
        : actions;
    const pool = candidates.length > 0 ? candidates : actions;

    if (pool.length > 0) {
      const picked = pool[Math.floor(Math.random() * pool.length)];
      const swing =
        Math.floor(Math.random() * (picked.maxDelta - picked.minDelta + 1)) +
        picked.minDelta;
      headlines.push(`📰 ${picked.headline}`);
      return {
        ...rival,
        approval: clamp(rival.approval + swing, 10, 75),
        recentAction: picked.headline,
      };
    }

    const fallbackSwing = Math.floor(Math.random() * 4) + 1;
    return {
      ...rival,
      approval: clamp(rival.approval + fallbackSwing, 10, 75),
    };
  });

  return {
    ...state,
    rivals: updatedRivals,
    actionLog: [...headlines, ...state.actionLog].slice(0, 8),
  };
}

export function pickLandmarkEvent(
  landmarkId: 'temple' | 'school' | 'tv' | 'station' | 'nightmarket',
  seenEvents: string[] = []
): ElectionEvent {
  const allEvents = LANDMARK_EVENTS[landmarkId];
  const unseen = allEvents.filter((evt) => !seenEvents.includes(evt.id));
  const pool = unseen.length > 0 ? unseen : allEvents;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function pickDailyRandomEvent(
  day: number,
  seenEvents: string[] = []
): ElectionEvent {
  const unseen = DAILY_RANDOM_EVENTS.filter((evt) => !seenEvents.includes(evt.id));
  const pool = unseen.length > 0 ? unseen : DAILY_RANDOM_EVENTS;
  const idx = Math.max(0, day - 1) % pool.length;
  return pool[idx];
}

export function assignBallotNumbers(
  playerChoice: number,
  rivals: GameState['rivals']
): { playerBallot: number; rivals: GameState['rivals'] } {
  const allNums = [1, 2, 3].filter((n) => n !== playerChoice);
  return {
    playerBallot: playerChoice,
    rivals: rivals.map((r, i) => ({
      ...r,
      ballotNumber: allNums[i] ?? i + 2,
    })),
  };
}

export function generateElectionResults(state: GameState): ElectionResultData {
  const totalVoters = 1000;
  const invalidVotes = state.playerVotedValidly ? 12 : 13;
  const validPool = totalVoters - invalidVotes;

  const playerApproval = Math.max(
    10,
    calculateApproval(state.support, state.integrity) + state.eveSpeechBonus
  );

  const weights = [
    playerApproval,
    ...state.rivals.map((r) => Math.max(10, r.approval)),
  ];
  const weightSum = weights.reduce((acc, w) => acc + w, 0);

  const playerVotes = Math.round((weights[0] / weightSum) * validPool);
  let assignedSoFar = playerVotes;

  const rivalResults = state.rivals.map((rival, idx) => {
    const isLast = idx === state.rivals.length - 1;
    const votes = isLast
      ? validPool - assignedSoFar
      : Math.round((weights[idx + 1] / weightSum) * validPool);
    assignedSoFar += votes;
    return {
      id: rival.id,
      name: rival.name,
      ballotNumber: rival.ballotNumber,
      colorHex: rival.colorHex,
      votes,
    };
  });

  const maxRivalVotes = Math.max(...rivalResults.map((r) => r.votes));
  const won = playerVotes >= maxRivalVotes;

  let titleAwarded = '熱心小公民';
  if (won && state.integrity >= 85) {
    titleAwarded = '清廉滿分人氣市長';
  } else if (won) {
    titleAwarded = '寶島幸福市新任小市長';
  } else if (state.integrity >= 85) {
    titleAwarded = '最有風度的清廉候選人';
  }

  return {
    totalVoters,
    invalidVotes,
    playerVotes,
    rivals: rivalResults,
    won,
    titleAwarded,
  };
}

export function canVisitLandmark(
  state: GameState,
  landmarkId: LandmarkId,
  energyCost: number,
  moneyCost: number
): { ok: boolean; reason?: string } {
  if (state.ap <= 0) {
    return { ok: false, reason: '今天行動值（AP）用完囉！' };
  }
  if (state.visitedToday.includes(landmarkId)) {
    return { ok: false, reason: '這個地點今天已經去過囉，換個地方拜票吧！' };
  }
  if (state.energy < energyCost) {
    return { ok: false, reason: '活力不夠了！回競選總部喝杯珍奶休息一下吧！' };
  }
  if (state.money < moneyCost) {
    return { ok: false, reason: '競選經費不足！可以回競選總部整理小額募款喔！' };
  }
  return { ok: true };
}
