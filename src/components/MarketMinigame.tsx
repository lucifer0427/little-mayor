import React, { useEffect, useState } from 'react';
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
}

const FRIENDLY_CITIZENS = [
  { emoji: '👵', label: '買菜阿嬤' },
  { emoji: '👴', label: '散步阿公' },
  { emoji: '👩‍👧', label: '親子媽媽' },
  { emoji: '🧑', label: '熱心青年' },
];

export const MarketMinigame: React.FC<MarketMinigameProps> = ({ onFinish }) => {
  const [timeLeft, setTimeLeft] = useState(18);
  const [score, setScore] = useState(0);
  const [politeMistake, setPoliteMistake] = useState(0);
  const [spots, setSpots] = useState<StallSpot[]>(() =>
    Array.from({ length: 6 }, (_, i) => ({
      id: i,
      type: 'empty',
      emoji: '🧺',
      label: '菜籃',
    }))
  );
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    if (ended) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setEnded(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [ended]);

  useEffect(() => {
    if (ended) return;
    const spawner = setInterval(() => {
      setSpots(
        Array.from({ length: 6 }, (_, i) => {
          const roll = Math.random();
          if (roll < 0.55) {
            const c = FRIENDLY_CITIZENS[Math.floor(Math.random() * FRIENDLY_CITIZENS.length)];
            return { id: i, type: 'friendly', emoji: c.emoji, label: c.label };
          }
          if (roll < 0.78) {
            return { id: i, type: 'busy', emoji: '🔪', label: '老闆正忙着切菜' };
          }
          return { id: i, type: 'empty', emoji: '🥬', label: '新鮮青菜' };
        })
      );
    }, 950);
    return () => clearInterval(spawner);
  }, [ended]);

  const handleTap = (spot: StallSpot) => {
    if (ended || spot.type === 'empty') return;
    if (spot.type === 'friendly') {
      sfx.pop();
      setScore((s) => s + 1);
    } else {
      sfx.error();
      setPoliteMistake((m) => m + 1);
    }
    setSpots((prev) =>
      prev.map((s) =>
        s.id === spot.id ? { ...s, type: 'empty', emoji: '🧻', label: '已發面紙' } : s
      )
    );
  };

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
      <div className="clay-card" style={{ maxWidth: 640, width: '100%' }}>
        <div style={{ marginBottom: '0.75rem' }}>
          <ClaySceneIllustration kind="market" height={116} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h1 style={{ fontSize: '1.45rem' }}>🥬 傳統早市：握手發面紙！</h1>
          <span className="clay-pill">⏱️ 剩餘 {timeLeft} 秒</span>
        </div>

        <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 1rem' }}>
          點擊微笑的阿公、阿嬤與家長「握手＋送面紙包」！注意不要打擾正在專心切菜（🔪）的攤販老闆喔！
        </p>

        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
          <span className="stat-chip">🧻 成功握手：{score}</span>
          <span className="stat-chip">😅 打擾到忙碌攤商：{politeMistake}</span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '0.75rem',
            marginBottom: '1.25rem',
          }}
        >
          {spots.map((spot) => (
            <button
              key={spot.id}
              type="button"
              disabled={ended}
              onClick={() => handleTap(spot)}
              style={{
                minHeight: 108,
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
              }}
            >
              <span style={{ fontSize: '2.2rem' }}>{spot.emoji}</span>
              <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>{spot.label}</span>
            </button>
          ))}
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
