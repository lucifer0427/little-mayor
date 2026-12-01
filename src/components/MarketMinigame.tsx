import React, { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../game/sound';
import type { StatDelta } from '../game/types';
import { ClaySceneIllustration } from './ClaySceneIllustration';

interface MarketMinigameProps {
  onFinish: (delta: StatDelta, summary: string) => void;
}

interface StallSpot {
  id: number;
  type: 'friendly' | 'busy' | 'empty';
  emoji: string;
  label: string;
  spawnedAt: number;
  expiresAt: number;
  generation: number;
}

interface FloatingPopup {
  key: number;
  spotId: number;
  text: string;
  kind: 'good' | 'bad';
}

const FRIENDLY_CITIZENS = [
  { emoji: '👵', label: '買菜阿嬤' },
  { emoji: '👴', label: '散步阿公' },
  { emoji: '👩‍👧', label: '親子媽媽' },
  { emoji: '🧑', label: '熱心青年' },
];

const BUSY_GRACE_MS = 300;

function rollSpotContent(forceActive = false): Pick<StallSpot, 'type' | 'emoji' | 'label'> {
  const roll = Math.random();
  if (roll < (forceActive ? 0.72 : 0.56)) {
    const c = FRIENDLY_CITIZENS[Math.floor(Math.random() * FRIENDLY_CITIZENS.length)];
    return { type: 'friendly', emoji: c.emoji, label: c.label };
  }
  if (roll < (forceActive ? 1.0 : 0.8)) {
    return { type: 'busy', emoji: '🔪', label: '老闆正忙著切菜' };
  }
  return { type: 'empty', emoji: '🥬', label: '新鮮青菜' };
}

function createInitialSpots(): StallSpot[] {
  const now = Date.now();
  return Array.from({ length: 6 }, (_, i) => {
    const content = rollSpotContent(i < 4);
    const lifetime = 1400 + Math.floor(Math.random() * 900);
    // Stagger initial expirations so spots refresh naturally one by one
    const staggerOffset = i * 220;
    return {
      id: i,
      ...content,
      spawnedAt: now,
      expiresAt: now + Math.max(1200, lifetime - 300 + staggerOffset),
      generation: 1,
    };
  });
}

export const MarketMinigame: React.FC<MarketMinigameProps> = ({ onFinish }) => {
  const [timeLeft, setTimeLeft] = useState(18);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [politeMistake, setPoliteMistake] = useState(0);
  const [spots, setSpots] = useState<StallSpot[]>(() => createInitialSpots());
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [ended, setEnded] = useState(false);

  const popupIdRef = useRef(0);
  const timeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const comboRef = useRef(combo);
  comboRef.current = combo;

  useEffect(() => {
    const timers = timeoutsRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  // Countdown interval
  useEffect(() => {
    if (ended) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev <= 0 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [ended]);

  // Countdown warning ticks & end-of-game transition
  useEffect(() => {
    if (ended) return;
    if (timeLeft > 0 && timeLeft <= 3) {
      sfx.tick();
    } else if (timeLeft === 0) {
      setEnded(true);
      sfx.success();
    }
  }, [timeLeft, ended]);

  // Per-spot staggered spawner
  useEffect(() => {
    if (ended) return;
    const spawner = setInterval(() => {
      const now = Date.now();
      setSpots((prev) => {
        let changed = false;
        const next = prev.map((spot) => {
          if (now < spot.expiresAt) return spot;
          changed = true;
          const content = rollSpotContent(false);
          const lifetime = 1400 + Math.floor(Math.random() * 900);
          return {
            id: spot.id,
            ...content,
            spawnedAt: now,
            expiresAt: now + lifetime,
            generation: spot.generation + 1,
          };
        });
        return changed ? next : prev;
      });
    }, 140);
    return () => clearInterval(spawner);
  }, [ended]);

  const spawnPopup = useCallback((spotId: number, text: string, kind: 'good' | 'bad') => {
    const key = ++popupIdRef.current;
    setPopups((prev) => [...prev.slice(-8), { key, spotId, text, kind }]);
    const t = setTimeout(() => {
      timeoutsRef.current.delete(t);
      setPopups((prev) => prev.filter((p) => p.key !== key));
    }, 700);
    timeoutsRef.current.add(t);
  }, []);

  const handleTap = useCallback(
    (spot: StallSpot) => {
      if (ended || spot.type === 'empty') return;
      const now = Date.now();

      if (spot.type === 'busy') {
        // Grace window right after spawn so players aren't punished on a sudden swap
        if (now - spot.spawnedAt < BUSY_GRACE_MS) {
          return;
        }
        sfx.error();
        setPoliteMistake((m) => m + 1);
        comboRef.current = 0;
        setCombo(0);
        spawnPopup(spot.id, '😅 打擾了！', 'bad');
        setSpots((prev) =>
          prev.map((s) =>
            s.id === spot.id
              ? {
                  ...s,
                  type: 'empty',
                  emoji: '🙏',
                  label: '抱歉借過',
                  expiresAt: now + 700,
                }
              : s
          )
        );
        return;
      }

      const nextCombo = comboRef.current + 1;
      comboRef.current = nextCombo;
      sfx.pop();
      setScore((s) => s + 1);
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      spawnPopup(spot.id, nextCombo >= 3 ? `🔥 x${nextCombo} +1` : '+1 🧻', 'good');

      setSpots((prev) =>
        prev.map((s) =>
          s.id === spot.id
            ? {
                ...s,
                type: 'empty',
                emoji: '🧻',
                label: '已發面紙',
                expiresAt: now + 750,
              }
            : s
        )
      );
    },
    [ended, spawnPopup]
  );

  // Keyboard 1-6 support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (ended || e.repeat) return;
      if (e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1;
        const target = spots[idx];
        if (target) {
          handleTap(target);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ended, spots, handleTap]);

  const handleComplete = () => {
    const net = Math.max(2, score - politeMistake);
    const elderGain = Math.min(12, Math.round(net * 0.8));
    const familyGain = Math.min(9, Math.round(net * 0.6));
    onFinish(
      { elder: elderGain, family: familyGain, integrity: politeMistake === 0 ? 3 : 0 },
      `你在傳統早市發出了 ${score} 包合法文宣面紙並親切握手！長輩支持度 +${elderGain}%、親子支持度 +${familyGain}%！`
    );
  };

  return (
    <main className="game-stage" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <style>{`
        @keyframes marketSpotPopIn {
          0% { transform: scale(0.84); opacity: 0.55; }
          65% { transform: scale(1.04); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes marketFloatUp {
          0% { transform: translate(-50%, 0); opacity: 1; }
          100% { transform: translate(-50%, -30px); opacity: 0; }
        }
        .market-spot-animate {
          animation: marketSpotPopIn 0.22s ease-out;
        }
        .market-float-popup {
          animation: marketFloatUp 0.68s ease-out forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .market-spot-animate,
          .market-float-popup {
            animation: none !important;
          }
        }
      `}</style>

      <div className="clay-card" style={{ maxWidth: 640, width: '100%' }}>
        <div style={{ marginBottom: '0.75rem' }}>
          <ClaySceneIllustration kind="market" height={116} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h1 style={{ fontSize: '1.45rem' }}>🥬 傳統早市：握手發面紙！</h1>
          <span
            className="clay-pill"
            style={{
              background: timeLeft <= 3 && !ended ? '#ffe0d6' : undefined,
              color: timeLeft <= 3 && !ended ? '#b93818' : undefined,
            }}
          >
            ⏱️ 剩餘 {timeLeft} 秒
          </span>
        </div>

        <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 0.85rem' }}>
          點擊微笑的阿公、阿嬤與家長（或按鍵盤 <strong>1–6</strong>）「握手＋送面紙包」！注意不要打擾正在專心切菜（🔪）的攤販老闆喔！
        </p>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <span className="stat-chip">🧻 成功握手：{score}</span>
          <span className="stat-chip">🔥 連擊：{combo}{bestCombo >= 3 ? `（最高 ${bestCombo}）` : ''}</span>
          <span className="stat-chip">😅 打擾到忙碌攤商：{politeMistake}</span>
        </div>

        <div
          aria-live="polite"
          style={{
            position: 'absolute',
            width: 1,
            height: 1,
            overflow: 'hidden',
            clip: 'rect(0, 0, 0, 0)',
            whiteSpace: 'nowrap',
          }}
        >
          {ended
            ? `早市拜票結束，共發出 ${score} 包面紙，打擾 ${politeMistake} 次。`
            : `剩餘 ${timeLeft} 秒，目前成功握手 ${score} 次，連擊 ${combo} 次。`}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '0.75rem',
            marginBottom: '1.25rem',
          }}
        >
          {spots.map((spot, idx) => {
            const spotPopups = popups.filter((p) => p.spotId === spot.id);
            return (
              <div key={spot.id} style={{ position: 'relative' }}>
                <button
                  key={`${spot.id}-${spot.generation}`}
                  type="button"
                  disabled={ended}
                  onClick={() => handleTap(spot)}
                  className="market-spot-animate"
                  aria-label={`攤位 ${idx + 1}：${spot.label}`}
                  style={{
                    width: '100%',
                    minHeight: 112,
                    borderRadius: '22px',
                    background:
                      spot.type === 'friendly'
                        ? '#fff3de'
                        : spot.type === 'busy'
                        ? '#ffe6e6'
                        : 'var(--bg-cream)',
                    boxShadow: 'var(--clay-shadow-card)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.3rem',
                    padding: '0.5rem',
                    position: 'relative',
                    cursor: ended || spot.type === 'empty' ? 'default' : 'pointer',
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      top: 8,
                      left: 10,
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      padding: '1px 6px',
                      borderRadius: '999px',
                      background: 'rgba(255,255,255,0.85)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    {idx + 1}
                  </span>
                  <span style={{ fontSize: '2.2rem' }}>{spot.emoji}</span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>{spot.label}</span>
                </button>
                {spotPopups.map((p) => (
                  <span
                    key={p.key}
                    className="market-float-popup"
                    style={{
                      position: 'absolute',
                      top: '18%',
                      left: '50%',
                      pointerEvents: 'none',
                      fontWeight: 900,
                      fontSize: '0.95rem',
                      whiteSpace: 'nowrap',
                      color: p.kind === 'good' ? '#1e7e45' : '#c0392b',
                      textShadow: '0 1px 0 rgba(255,255,255,0.9)',
                    }}
                  >
                    {p.text}
                  </span>
                ))}
              </div>
            );
          })}
        </div>

        {ended && (
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontWeight: 900, fontSize: '1.1rem', marginBottom: '0.75rem' }}>
              🎉 早市拜票結束！共發出 {score} 包合法文宣面紙！
            </p>
            <button type="button" className="clay-btn clay-btn--green" onClick={handleComplete}>
              ✅ 回到城市地圖
            </button>
          </div>
        )}
      </div>
    </main>
  );
};
