import React, { useEffect, useState } from 'react';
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

export const TruckMinigame: React.FC<TruckMinigameProps> = ({
  ballotNumber,
  playerName,
  onFinish,
}) => {
  const [timeLeft, setTimeLeft] = useState(20);
  const [zoneIdx, setZoneIdx] = useState(0);
  const [cheers, setCheers] = useState(0);
  const [noisePenalty, setNoisePenalty] = useState(0);
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    if (ended) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setEnded(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [ended]);

  useEffect(() => {
    if (ended) return;
    const z = setInterval(() => {
      setZoneIdx((i) => (i + 1) % STREET_ZONES.length);
    }, 2400);
    return () => clearInterval(z);
  }, [ended]);

  const currentZone = STREET_ZONES[zoneIdx];

  const handleBroadcast = () => {
    if (ended) return;
    if (currentZone.zone === 'normal') {
      sfx.pop();
      setCheers((c) => c + 1);
    } else {
      sfx.error();
      setNoisePenalty((p) => p + 1);
    }
  };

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

  return (
    <main className="game-stage" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div className="clay-card" style={{ maxWidth: 620, width: '100%', textAlign: 'center' }}>
        <div style={{ marginBottom: '0.75rem' }}>
          <ClaySceneIllustration kind="street" height={116} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h1 style={{ fontSize: '1.45rem' }}>🚐 宣傳車掃街廣播！</h1>
          <span className="clay-pill">⏱️ 剩餘 {timeLeft} 秒</span>
        </div>

        <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 1rem' }}>
          經過熱鬧街道時猛按「大聲公廣播」拉票！看到 🏥 醫院或 🏫 學校時，一定要停手保持安靜！
        </p>

        <div
          style={{
            padding: '1.5rem 1rem',
            borderRadius: '24px',
            background: currentZone.zone === 'quiet' ? '#ffe6e6' : '#e8f9ee',
            boxShadow: 'var(--clay-shadow-card)',
            marginBottom: '1rem',
          }}
        >
          <div style={{ fontSize: '3rem' }}>{currentZone.icon}</div>
          <div style={{ fontWeight: 900, fontSize: '1.25rem', marginTop: '0.25rem' }}>
            {currentZone.label}
          </div>
          <div style={{ marginTop: '0.5rem', fontSize: '0.92rem', fontWeight: 700 }}>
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
          <button
            type="button"
            className="clay-btn clay-btn--orange"
            style={{ fontSize: '1.2rem', padding: '1rem 2rem' }}
            onClick={handleBroadcast}
          >
            📣 廣播拜託支持！
          </button>
        ) : (
          <button type="button" className="clay-btn clay-btn--green" onClick={handleComplete}>
            ✅ 結束掃街，回到城市地圖
          </button>
        )}
      </div>
    </main>
  );
};
