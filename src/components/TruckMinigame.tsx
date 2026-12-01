import React, { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../game/sound';
import type { StatDelta } from '../game/types';
import { ClaySceneIllustration } from './ClaySceneIllustration';

interface TruckMinigameProps {
  ballotNumber: number;
  playerName: string;
  onFinish: (delta: StatDelta, summary: string) => void;
}

const STREET_ZONES: Array<{ zone: 'normal' | 'quiet'; icon: string; label: string }> = [
  { zone: 'normal', icon: '🏪', label: '熱鬧商店街' },
  { zone: 'quiet', icon: '🏥', label: '市立醫院（請保持安靜）' },
  { zone: 'normal', icon: '🏘️', label: '幸福社區巷口' },
  { zone: 'quiet', icon: '🏫', label: '國小上課中（請勿廣播）' },
  { zone: 'normal', icon: '🚉', label: '捷運站前廣場' },
];

const ZONE_DURATION_MS = 2400;
const TELEGRAPH_LEAD_MS = 800;
const COOLDOWN_MS = 240;

export const TruckMinigame: React.FC<TruckMinigameProps> = ({
  ballotNumber,
  playerName,
  onFinish,
}) => {
  const [timeLeft, setTimeLeft] = useState(20);
  const [zoneIdx, setZoneIdx] = useState(0);
  const [telegraphQuiet, setTelegraphQuiet] = useState(false);
  const [cheers, setCheers] = useState(0);
  const [noisePenalty, setNoisePenalty] = useState(0);
  const [cooldownActive, setCooldownActive] = useState(false);
  const [feedbackKind, setFeedbackKind] = useState<'cheer' | 'penalty' | null>(null);
  const [wavePulse, setWavePulse] = useState(0);
  const [ended, setEnded] = useState(false);

  const cooldownRef = useRef(false);
  const timeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timeoutsRef.current.delete(id);
      fn();
    }, ms);
    timeoutsRef.current.add(id);
    return id;
  }, []);

  useEffect(() => {
    const timers = timeoutsRef.current;
    return () => {
      cooldownRef.current = false;
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  // Countdown interval
  useEffect(() => {
    if (ended) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => (prev <= 0 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [ended]);

  // Countdown warning ticks & end-of-game transition
  useEffect(() => {
    if (ended) return;
    if (timeLeft > 0 && timeLeft <= 3) {
      sfx.tick();
    } else if (timeLeft === 0) {
      setEnded(true);
      setTelegraphQuiet(false);
      sfx.success();
    }
  }, [timeLeft, ended]);

  // Zone transitions with ~0.8s yellow telegraph warning before quiet zones
  useEffect(() => {
    if (ended) return;
    const nextIdx = (zoneIdx + 1) % STREET_ZONES.length;
    const nextIsQuiet = STREET_ZONES[nextIdx].zone === 'quiet';

    let telegraphTimer: ReturnType<typeof setTimeout> | null = null;
    if (nextIsQuiet) {
      telegraphTimer = setTimeout(() => {
        setTelegraphQuiet(true);
      }, ZONE_DURATION_MS - TELEGRAPH_LEAD_MS);
    }

    const switchTimer = setTimeout(() => {
      setTelegraphQuiet(false);
      setZoneIdx(nextIdx);
    }, ZONE_DURATION_MS);

    return () => {
      if (telegraphTimer) clearTimeout(telegraphTimer);
      clearTimeout(switchTimer);
    };
  }, [zoneIdx, ended]);

  const currentZone = STREET_ZONES[zoneIdx];

  const handleBroadcast = useCallback(() => {
    if (ended || cooldownRef.current || cooldownActive) return;

    cooldownRef.current = true;
    setCooldownActive(true);
    scheduleTimeout(() => {
      cooldownRef.current = false;
      setCooldownActive(false);
    }, COOLDOWN_MS);

    if (currentZone.zone === 'normal') {
      if (cheers % 3 === 2) {
        sfx.cheer();
      } else {
        sfx.pop();
      }
      setCheers((c) => c + 1);
      setWavePulse((w) => w + 1);
      setFeedbackKind('cheer');
      scheduleTimeout(() => {
        setFeedbackKind((prev) => (prev === 'cheer' ? null : prev));
      }, 340);
    } else {
      sfx.error();
      setNoisePenalty((p) => p + 1);
      setFeedbackKind('penalty');
      scheduleTimeout(() => {
        setFeedbackKind((prev) => (prev === 'penalty' ? null : prev));
      }, 380);
    }
  }, [ended, cooldownActive, currentZone.zone, cheers, scheduleTimeout]);

  // Space / Enter keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (ended || e.repeat) return;
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        handleBroadcast();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleBroadcast();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ended, handleBroadcast]);

  const handleComplete = () => {
    const youthGain = Math.min(11, Math.max(2, Math.round(cheers * 0.7)));
    const familyGain = Math.min(8, Math.max(1, Math.round(cheers * 0.5)));
    const integrityDelta = noisePenalty === 0 ? 4 : -noisePenalty * 3;
    onFinish(
      { youth: youthGain, family: familyGain, integrity: integrityDelta },
      noisePenalty === 0
        ? `宣傳車掃街大成功！你遵守醫院與學校安靜區規範，青年支持度 +${youthGain}%、誠信度 +4！`
        : `宣傳車共獲得 ${cheers} 次歡呼，但經過醫院／學校時廣播了 ${noisePenalty} 次，下次記得關掉大聲公喔！`
    );
  };

  const zoneBg =
    currentZone.zone === 'quiet'
      ? '#ffe6e6'
      : telegraphQuiet
      ? '#fff6cc'
      : '#e8f9ee';

  return (
    <main className="game-stage" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <style>{`
        @keyframes truckBounce {
          0% { transform: translateY(0) scale(1); }
          40% { transform: translateY(-7px) scale(1.06); }
          100% { transform: translateY(0) scale(1); }
        }
        @keyframes truckShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-7px); }
          40% { transform: translateX(7px); }
          60% { transform: translateX(-5px); }
          80% { transform: translateX(5px); }
        }
        @keyframes soundWaveExpand {
          0% { transform: scale(0.75); opacity: 0.9; }
          100% { transform: scale(1.45); opacity: 0; }
        }
        @keyframes cooldownDrain {
          0% { width: 100%; }
          100% { width: 0%; }
        }
        .truck-anim-bounce {
          animation: truckBounce 0.32s ease-out;
        }
        .truck-anim-shake {
          animation: truckShake 0.36s ease-in-out;
        }
        .truck-wave-ring {
          animation: soundWaveExpand 0.42s ease-out forwards;
        }
        .truck-cooldown-fill {
          animation: cooldownDrain ${COOLDOWN_MS}ms linear forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .truck-anim-bounce,
          .truck-anim-shake,
          .truck-wave-ring,
          .truck-cooldown-fill {
            animation: none !important;
          }
        }
      `}</style>

      <div className="clay-card" style={{ maxWidth: 620, width: '100%', textAlign: 'center' }}>
        <div style={{ marginBottom: '0.75rem' }}>
          <ClaySceneIllustration kind="street" height={116} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h1 style={{ fontSize: '1.45rem' }}>🚐 宣傳車掃街廣播！</h1>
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

        <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 0.9rem' }}>
          經過熱鬧街道時按「大聲公廣播」（或按 <strong>空白鍵 / Enter</strong>）拉票！看到 🏥 醫院或 🏫 學校時，一定要停手保持安靜！
        </p>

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
            ? `掃街結束，共獲得 ${cheers} 次歡呼，違規噪音 ${noisePenalty} 次。`
            : telegraphQuiet
            ? '即將進入靜音區！請準備停止廣播。'
            : `${currentZone.label}。市民歡呼 ${cheers} 次，違規噪音 ${noisePenalty} 次。`}
        </div>

        <div
          className={feedbackKind === 'penalty' ? 'truck-anim-shake' : undefined}
          style={{
            padding: '1.35rem 1rem',
            borderRadius: '24px',
            background: zoneBg,
            boxShadow: 'var(--clay-shadow-card)',
            marginBottom: '1rem',
            transition: 'background-color 0.2s ease',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {telegraphQuiet && currentZone.zone === 'normal' && !ended && (
            <div
              style={{
                display: 'inline-block',
                marginBottom: '0.5rem',
                padding: '0.25rem 0.75rem',
                borderRadius: '999px',
                background: '#ffcf40',
                color: '#6b3e00',
                fontWeight: 900,
                fontSize: '0.88rem',
                boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
              }}
            >
              ⚠️ 即將進入靜音區！
            </div>
          )}

          <div
            style={{
              position: 'relative',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
            }}
          >
            <span style={{ fontSize: '3rem' }}>{currentZone.icon}</span>
            <span
              className={feedbackKind === 'cheer' ? 'truck-anim-bounce' : undefined}
              style={{ fontSize: '2.4rem', display: 'inline-block' }}
            >
              🚐
            </span>
            {wavePulse > 0 && feedbackKind === 'cheer' && (
              <span
                key={wavePulse}
                aria-hidden="true"
                className="truck-wave-ring"
                style={{
                  position: 'absolute',
                  right: -12,
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  border: '3px solid #ff9248',
                  pointerEvents: 'none',
                }}
              />
            )}
          </div>

          <div style={{ fontWeight: 900, fontSize: '1.25rem', marginTop: '0.25rem' }}>
            {currentZone.label}
          </div>
          <div style={{ marginTop: '0.45rem', fontSize: '0.92rem', fontWeight: 700 }}>
            {currentZone.zone === 'quiet'
              ? '🤫 靜音區！請暫停廣播！'
              : `📢 快喊：「${ballotNumber} 號 ${playerName}，拜託支持！」`}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <span className="stat-chip">❤️ 市民歡呼：{cheers}</span>
          <span className="stat-chip">🤫 違規噪音：{noisePenalty}</span>
        </div>

        {!ended ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              className="clay-btn clay-btn--orange"
              disabled={cooldownActive}
              style={{
                fontSize: '1.2rem',
                padding: '1rem 2rem',
                opacity: cooldownActive ? 0.82 : 1,
                minWidth: 240,
              }}
              onClick={handleBroadcast}
            >
              📣 廣播拜託支持！
            </button>
            <div
              aria-hidden="true"
              style={{
                width: 200,
                height: 6,
                borderRadius: 999,
                background: 'rgba(0,0,0,0.08)',
                overflow: 'hidden',
              }}
            >
              {cooldownActive && (
                <div
                  className="truck-cooldown-fill"
                  style={{
                    height: '100%',
                    background: 'linear-gradient(90deg, #ff9f43, #ff6b35)',
                    borderRadius: 999,
                  }}
                />
              )}
            </div>
          </div>
        ) : (
          <button type="button" className="clay-btn clay-btn--green" onClick={handleComplete}>
            ✅ 結束掃街，回到城市地圖
          </button>
        )}
      </div>
    </main>
  );
};
