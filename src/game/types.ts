export type GamePhase =
  | 'title'
  | 'setup'
  | 'draw'
  | 'map'
  | 'minigame'
  | 'event'
  | 'eve'
  | 'vote'
  | 'counting'
  | 'result';

export type VoterGroup = 'family' | 'elder' | 'youth';

export interface VoterSupport {
  family: number; // 親子家庭 0-100
  elder: number;  // 長輩鄉親 0-100
  youth: number;  // 青年上班族 0-100
}

export interface HeroPreset {
  id: string;
  defaultName: string;
  nickname: string;
  colorName: string;
  colorHex: string;
  avatarUrl?: string;
  tagline: string;
  bio: string;
  bonusGroup: VoterGroup;
}

export interface RivalAction {
  headline: string;
  minDelta: number;
  maxDelta: number;
}

export interface RivalCandidate {
  id: string;
  name: string;
  ballotNumber: number;
  colorHex: string;
  avatarUrl?: string;
  slogan: string;
  approval: number;
  policies: string[];
  recentAction?: string;
}

export interface PolicyItem {
  id: string;
  title: string;
  icon: string;
  summary: string;
  targetGroup: VoterGroup;
  bonusPoints: number;
}

export type LandmarkId =
  | 'market'
  | 'street'
  | 'temple'
  | 'school'
  | 'tv'
  | 'station'
  | 'nightmarket'
  | 'hq';

export interface LandmarkInfo {
  id: LandmarkId;
  name: string;
  icon: string;
  shortDesc: string;
  apCost: number;
  energyCost: number;
  moneyCost: number;
  kind: 'minigame-market' | 'minigame-truck' | 'quiz' | 'rest';
  unlockEncyclopediaId?: string;
}

export interface StatDelta {
  family?: number;
  elder?: number;
  youth?: number;
  energy?: number;
  money?: number;
  integrity?: number;
}

export interface ChoiceOption {
  id: string;
  label: string;
  feedback: string;
  delta: StatDelta;
  unlockEncyclopediaId?: string;
}

export interface ElectionEvent {
  id: string;
  title: string;
  badge: string;
  description: string;
  choices: ChoiceOption[];
}

export interface EncyclopediaEntry {
  id: string;
  title: string;
  icon: string;
  summary: string;
  detail: string;
}

export interface ElectionResultData {
  totalVoters: number;
  invalidVotes: number;
  playerVotes: number;
  rivals: Array<{
    id: string;
    name: string;
    ballotNumber: number;
    colorHex: string;
    votes: number;
  }>;
  won: boolean;
  titleAwarded: string;
}

export interface GameState {
  phase: GamePhase;
  day: number; // 1 ~ 6 (Day 7 is voting)
  maxDays: number;
  ap: number;
  maxAp: number;
  heroId: string;
  playerName: string;
  ballotNumber: number;
  selectedPolicies: string[];
  support: VoterSupport;
  energy: number;    // 0 ~ 100
  money: number;     // 競選經費 (NT$ 單位: 元)
  integrity: number; // 誠信度 0 ~ 100
  rivals: RivalCandidate[];
  visitedToday: LandmarkId[];
  seenEvents: string[];
  activeLandmark: LandmarkId | null;
  activeEvent: ElectionEvent | null;
  unlockedEncyclopedia: string[];
  eveSpeechBonus: number;
  playerVotedValidly: boolean;
  result: ElectionResultData | null;
  actionLog: string[];
}
