import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { CandidateSetup } from './components/CandidateSetup';
import { CivicEncyclopedia } from './components/CivicEncyclopedia';
import { ClayAvatar } from './components/ClayAvatar';
import { ElectionBulletinModal } from './components/ElectionBulletinModal';
import { ElectionEveModal } from './components/ElectionEveModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EventModal } from './components/EventModal';
import { HudBar } from './components/HudBar';
import { MarketMinigame } from './components/MarketMinigame';
import { NumberDrawModal } from './components/NumberDrawModal';
import { ResultCertificate } from './components/ResultCertificate';
import { TitleScreen } from './components/TitleScreen';
import { TruckMinigame } from './components/TruckMinigame';
import { VoteCounting } from './components/VoteCounting';
import { VotingBooth } from './components/VotingBooth';
import { LANDMARKS } from './game/data';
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
  unlockEncyclopedia,
} from './game/engine';
import { sfx } from './game/sound';
import {
  clearSavedGameState,
  loadSavedGameState,
  loadUnlockedEncyclopedia,
  saveGameState,
} from './game/storage';
import type { ChoiceOption, GameState, LandmarkId, StatDelta } from './game/types';

const ClayCityCanvas = lazy(() =>
  import('./components/three/ClayCityCanvas').then((m) => ({
    default: m.ClayCityCanvas,
  }))
);

const ONBOARDING_DISMISSED_KEY = 'little-mayor-onboarding-dismissed';

function loadOnboardingDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(ONBOARDING_DISMISSED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function App() {
  const [state, setState] = useState<GameState>(() => ({
    ...createInitialGameState(),
    unlockedEncyclopedia: loadUnlockedEncyclopedia(),
  }));
  const [savedGame, setSavedGame] = useState<GameState | null>(() => loadSavedGameState());
  const [muted, setMuted] = useState<boolean>(() => sfx.muted);
  const [encyclopediaOpen, setEncyclopediaOpen] = useState(false);
  const [bulletinOpen, setBulletinOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [newsExpanded, setNewsExpanded] = useState(false);
  const [onboardingDismissed, setOnboardingDismissed] = useState<boolean>(() =>
    loadOnboardingDismissed()
  );
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (state.phase === 'result') {
      clearSavedGameState();
      setSavedGame(null);
    } else if (state.phase !== 'title') {
      saveGameState(state);
    }
  }, [state]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const toggleMute = () => {
    const sfxCompat = sfx as unknown as { muted: boolean; toggleMute?: () => boolean };
    const nextMuted =
      typeof sfxCompat.toggleMute === 'function' ? sfxCompat.toggleMute() : !sfx.muted;
    if (typeof sfxCompat.toggleMute !== 'function') {
      sfx.muted = nextMuted;
    }
    setMuted(nextMuted);
  };

  const dismissOnboarding = () => {
    sfx.pop();
    setOnboardingDismissed(true);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(ONBOARDING_DISMISSED_KEY, 'true');
      } catch {
        // Ignore storage errors
      }
    }
  };

  const advanceAfterAction = (nextState: GameState, logLine: string): GameState => {
    let updated: GameState = {
      ...nextState,
      actionLog: [logLine, ...nextState.actionLog].slice(0, 8),
    };

    if (updated.ap <= 0) {
      // Trigger daily random event at end of day
      const dailyEvt = pickDailyRandomEvent(updated.day, updated.seenEvents);
      updated = {
        ...updated,
        phase: 'event',
        activeLandmark: null,
        activeEvent: dailyEvt,
      };
    } else {
      updated = {
        ...updated,
        phase: 'map',
        activeLandmark: null,
      };
    }
    return updated;
  };

  const handleSelectLandmark = (id: LandmarkId) => {
    const info = LANDMARKS.find((l) => l.id === id);
    if (!info) return;

    const check = canVisitLandmark(state, id, info.energyCost, info.moneyCost);
    if (!check.ok) {
      sfx.error();
      showToast(check.reason ?? '目前無法前往這裡喔！');
      return;
    }

    sfx.pop();

    let next: GameState = {
      ...state,
      ap: state.ap - info.apCost,
      energy: Math.max(0, state.energy - info.energyCost),
      money: Math.max(0, state.money - info.moneyCost),
      visitedToday: [...state.visitedToday, id],
      activeLandmark: id,
    };
    next = unlockEncyclopedia(next, info.unlockEncyclopediaId);

    if (info.kind === 'rest') {
      sfx.success();
      next = applyStatDelta(next, { energy: 35, money: 3000 });
      showToast('🧋 喝了珍珠奶茶活力滿滿！活力 +35、合法小額募款 +$3,000！');
      setState(advanceAfterAction(next, '回競選總部喝珍奶休息，活力恢復！'));
      return;
    }

    if (info.kind === 'minigame-market' || info.kind === 'minigame-truck') {
      setState({ ...next, phase: 'minigame' });
      return;
    }

    if (
      info.kind === 'quiz' &&
      (id === 'temple' ||
        id === 'school' ||
        id === 'tv' ||
        id === 'station' ||
        id === 'nightmarket')
    ) {
      const evt = pickLandmarkEvent(id, state.seenEvents);
      setState({ ...next, phase: 'event', activeEvent: evt });
    }
  };

  const handleFinishMinigame = (delta: StatDelta, summary: string) => {
    sfx.success();
    const afterDelta = applyStatDelta(state, delta);
    showToast(summary);
    setState(advanceAfterAction(afterDelta, summary));
  };

  const handleResolveEvent = (choice: ChoiceOption) => {
    let next = applyStatDelta(state, choice.delta);
    next = unlockEncyclopedia(next, choice.unlockEncyclopediaId);

    const resolvedEventId = state.activeEvent?.id;
    const seenEvents =
      resolvedEventId && !next.seenEvents.includes(resolvedEventId)
        ? [...next.seenEvents, resolvedEventId]
        : next.seenEvents;
    next = { ...next, seenEvents };

    const wasEndOfDayEvent = next.ap <= 0;
    if (wasEndOfDayEvent) {
      next = simulateRivalsGrowth(next);
      if (next.day >= next.maxDays) {
        next = unlockEncyclopedia(next, 'eve');
        setState({
          ...next,
          phase: 'eve',
          activeEvent: null,
          actionLog: [choice.feedback, ...next.actionLog].slice(0, 8),
        });
      } else {
        setState({
          ...next,
          day: next.day + 1,
          ap: next.maxAp,
          visitedToday: [],
          phase: 'map',
          activeEvent: null,
          actionLog: [`📅 第 ${next.day + 1} 天開始！`, choice.feedback, ...next.actionLog].slice(0, 8),
        });
      }
    } else {
      setState({
        ...next,
        phase: 'map',
        activeEvent: null,
        actionLog: [choice.feedback, ...next.actionLog].slice(0, 8),
      });
    }
  };

  const handleEndDayEarly = () => {
    sfx.pop();
    const dailyEvt = pickDailyRandomEvent(state.day, state.seenEvents);
    setState({
      ...state,
      ap: 0,
      phase: 'event',
      activeEvent: dailyEvt,
    });
  };

  const playerApproval = calculateApproval(state.support, state.integrity);

  return (
    <div className="app-shell">
      {state.phase !== 'map' && (
        <button
          type="button"
          className="clay-btn clay-btn--cream global-mute-btn"
          onClick={toggleMute}
          aria-label={muted ? '開啟音效' : '關閉音效'}
          title={muted ? '開啟音效' : '關閉音效'}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      )}

      {toastMsg && (
        <div role="status" aria-live="polite" className="clay-card floating-toast">
          {toastMsg}
        </div>
      )}

      {state.phase === 'title' && (
        <TitleScreen
          savedGame={savedGame}
          onResumeSaved={() => {
            if (!savedGame) return;
            sfx.pop();
            setState(savedGame);
          }}
          onStartNew={() => {
            sfx.pop();
            clearSavedGameState();
            setSavedGame(null);
            setState({
              ...createInitialGameState(),
              unlockedEncyclopedia: loadUnlockedEncyclopedia(),
              phase: 'setup',
            });
          }}
          onOpenEncyclopedia={() => {
            sfx.pop();
            setEncyclopediaOpen(true);
          }}
        />
      )}

      {state.phase === 'setup' && (
        <CandidateSetup
          initialHeroId={state.heroId}
          initialName={state.playerName}
          initialPolicies={state.selectedPolicies}
          onConfirm={(heroId, playerName, selectedPolicies) => {
            const support = applyPoliciesToSupport(heroId, selectedPolicies);
            setState({
              ...state,
              heroId,
              playerName,
              selectedPolicies,
              support,
              phase: 'draw',
            });
          }}
        />
      )}

      {state.phase === 'draw' && (
        <NumberDrawModal
          playerName={state.playerName}
          onComplete={(picked) => {
            const assigned = assignBallotNumbers(picked, state.rivals);
            let next: GameState = {
              ...state,
              ballotNumber: assigned.playerBallot,
              rivals: assigned.rivals,
              phase: 'map',
            };
            next = unlockEncyclopedia(next, 'draw');
            setState(next);
          }}
        />
      )}

      {state.phase === 'map' && (
        <div className="game-stage">
          <HudBar
            state={state}
            muted={muted}
            onToggleMute={toggleMute}
            onOpenEncyclopedia={() => {
              sfx.pop();
              setEncyclopediaOpen(true);
            }}
            onOpenBulletin={() => {
              sfx.pop();
              setBulletinOpen(true);
            }}
          />

          {state.day === 1 && !onboardingDismissed && (
            <section className="clay-card onboarding-banner" aria-label="新手選戰指引">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div>
                  <strong style={{ fontSize: '1rem', display: 'block', marginBottom: '0.35rem' }}>
                    🌟 第 1 天選戰小幫手（3 步驟快速上手）
                  </strong>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1.1rem', fontSize: '0.86rem', fontWeight: 700 }}>
                    <span>1️⃣ 🎯 行動點數 AP：每天有 2 次拜訪機會</span>
                    <span>2️⃣ 📊 隨時留意支持度、活力、經費與誠信</span>
                    <span>3️⃣ 🗺️ 點擊 3D 地標或右側清單出發！</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="clay-btn clay-btn--orange"
                  style={{ padding: '0.45rem 0.95rem', fontSize: '0.84rem', minHeight: 38 }}
                  onClick={dismissOnboarding}
                >
                  知道了！開始跑行程 ✨
                </button>
              </div>
            </section>
          )}

          <main className="map-layout">
            <ErrorBoundary
              title="3D 城市地圖暫時無法顯示"
              message="可能是裝置的 3D 繪圖暫時忙線中，你可以改用右側清單模式繼續跑行程！"
              onFallback={() => showToast('已切換為右側清單模式，一樣可以拜訪所有地點！')}
            >
              <Suspense
                fallback={
                  <div
                    className="city-viewport"
                    style={{ display: 'grid', placeItems: 'center', fontWeight: 900 }}
                  >
                    🏙️ 正在塑形 3D 黏土「寶島幸福市」…
                  </div>
                }
              >
                <ClayCityCanvas
                  isNight={state.day === state.maxDays}
                  visitedToday={state.visitedToday}
                  onSelectLandmark={handleSelectLandmark}
                />
              </Suspense>
            </ErrorBoundary>

            <aside className="side-panel">
              <section className="clay-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                  <h2 style={{ fontSize: '1.12rem' }}>📍 今日行程（AP: {state.ap}/{state.maxAp}）</h2>
                  <button
                    type="button"
                    className="clay-btn clay-btn--cream"
                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem', minHeight: 36 }}
                    onClick={handleEndDayEarly}
                  >
                    結束今天 →
                  </button>
                </div>

                <div className="landmark-list">
                  {LANDMARKS.map((lm) => {
                    const visited = state.visitedToday.includes(lm.id);
                    const check = canVisitLandmark(state, lm.id, lm.energyCost, lm.moneyCost);
                    return (
                      <button
                        key={lm.id}
                        type="button"
                        className="landmark-btn"
                        disabled={!check.ok}
                        onClick={() => handleSelectLandmark(lm.id)}
                      >
                        <div>
                          <div style={{ fontWeight: 900, fontSize: '0.96rem' }}>
                            {lm.icon} {lm.name} {visited ? '（已完成）' : ''}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {lm.kind === 'rest'
                              ? '恢復活力 +35・募款 +$3,000'
                              : `⚡-${lm.energyCost}・💰-$${lm.moneyCost.toLocaleString()}`}
                          </div>
                        </div>
                        <span style={{ fontWeight: 900, fontSize: '0.9rem' }}>
                          {visited ? '✅' : 'GO →'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="clay-card">
                <h2 style={{ fontSize: '1.05rem', marginBottom: '0.55rem' }}>📊 最新民調戰況</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.88rem', fontWeight: 700 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>🌟 {state.ballotNumber} 號 {state.playerName}（你）</span>
                    <span>{playerApproval}%</span>
                  </div>
                  {state.rivals.map((r) => (
                    <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                        <ClayAvatar id={r.id} name={r.name} size={38} avatarUrl={r.avatarUrl} />
                        {r.ballotNumber} 號 {r.name}
                      </span>
                      <span>{r.approval}%</span>
                    </div>
                  ))}
                </div>
                <hr style={{ border: 'none', borderTop: '2px dashed #eddcc7', margin: '0.65rem 0' }} />
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  親子 {state.support.family}% ・ 長輩 {state.support.elder}% ・ 青年 {state.support.youth}%
                </div>
              </section>

              <section className="clay-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                  <h2 style={{ fontSize: '1.02rem' }}>📰 競選日報</h2>
                  {state.actionLog.length > 3 && (
                    <button
                      type="button"
                      className="clay-btn clay-btn--cream"
                      style={{ padding: '0.2rem 0.65rem', fontSize: '0.76rem', minHeight: 30 }}
                      onClick={() => setNewsExpanded((prev) => !prev)}
                      aria-expanded={newsExpanded}
                    >
                      {newsExpanded ? '收合 ▲' : `展開 (${state.actionLog.length}) ▼`}
                    </button>
                  )}
                </div>
                {state.actionLog.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    選戰剛開始，快去拜訪市民吧！
                  </p>
                ) : (
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: '1.1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.32rem',
                      fontSize: '0.82rem',
                      color: 'var(--text-cocoa)',
                      fontWeight: 600,
                    }}
                  >
                    {(newsExpanded ? state.actionLog : state.actionLog.slice(0, 3)).map((entry, idx) => (
                      <li key={`${idx}-${entry}`}>{entry}</li>
                    ))}
                  </ul>
                )}
              </section>
            </aside>
          </main>
        </div>
      )}

      {state.phase === 'minigame' && state.activeLandmark === 'market' && (
        <MarketMinigame onFinish={handleFinishMinigame} />
      )}

      {state.phase === 'minigame' && state.activeLandmark === 'street' && (
        <TruckMinigame
          ballotNumber={state.ballotNumber}
          playerName={state.playerName}
          onFinish={handleFinishMinigame}
        />
      )}

      {state.phase === 'eve' && (
        <ElectionEveModal
          playerName={state.playerName}
          ballotNumber={state.ballotNumber}
          onFinishEve={(bonus) => {
            let next: GameState = {
              ...state,
              eveSpeechBonus: bonus,
              phase: 'vote',
            };
            next = unlockEncyclopedia(next, 'secretvote');
            setState(next);
          }}
        />
      )}

      {state.phase === 'vote' && (
        <VotingBooth
          playerName={state.playerName}
          heroId={state.heroId}
          ballotNumber={state.ballotNumber}
          rivals={state.rivals}
          onCastVote={(valid) => {
            let next: GameState = {
              ...state,
              playerVotedValidly: valid,
            };
            next = unlockEncyclopedia(next, 'counting');
            const result = generateElectionResults(next);
            setState({
              ...next,
              result,
              phase: 'counting',
            });
          }}
        />
      )}

      {state.phase === 'counting' && state.result && (
        <VoteCounting
          playerName={state.playerName}
          heroId={state.heroId}
          ballotNumber={state.ballotNumber}
          result={state.result}
          onFinishCounting={() => setState({ ...state, phase: 'result' })}
        />
      )}

      {state.phase === 'result' && state.result && (
        <ResultCertificate
          playerName={state.playerName}
          heroId={state.heroId}
          ballotNumber={state.ballotNumber}
          integrity={state.integrity}
          unlockedCount={state.unlockedEncyclopedia.length}
          selectedPolicyIds={state.selectedPolicies}
          result={state.result}
          onPlayAgain={() => {
            sfx.pop();
            setState({
              ...createInitialGameState(),
              unlockedEncyclopedia: loadUnlockedEncyclopedia(),
              phase: 'setup',
            });
          }}
          onOpenEncyclopedia={() => {
            sfx.pop();
            setEncyclopediaOpen(true);
          }}
        />
      )}

      <EventModal event={state.activeEvent} onResolve={handleResolveEvent} />

      <CivicEncyclopedia
        open={encyclopediaOpen}
        unlockedIds={state.unlockedEncyclopedia}
        onClose={() => setEncyclopediaOpen(false)}
      />

      <ElectionBulletinModal
        open={bulletinOpen}
        state={state}
        onClose={() => setBulletinOpen(false)}
      />
    </div>
  );
}

export default App;
