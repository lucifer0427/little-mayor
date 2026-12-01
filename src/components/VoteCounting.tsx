import React, { useEffect, useState } from 'react';
import { HERO_PRESETS } from '../game/data';
import { sfx } from '../game/sound';
import type { ElectionResultData } from '../game/types';

interface VoteCountingProps {
  playerName: string;
  heroId: string;
  ballotNumber: number;
  result: ElectionResultData;
  onFinishCounting: () => void;
}

export const VoteCounting: React.FC<VoteCountingProps> = ({
  playerName,
  heroId,
  ballotNumber,
  result,
  onFinishCounting,
}) => {
  const [step, setStep] = useState(0);
  const totalSteps = 10;
  const hero = HERO_PRESETS.find((h) => h.id === heroId) ?? HERO_PRESETS[0];

  useEffect(() => {
    if (step >= totalSteps) {
      sfx.fanfare();
      return;
    }
    const timer = setTimeout(() => {
      sfx.pop();
      setStep((s) => s + 1);
    }, 360);
    return () => clearTimeout(timer);
  }, [step]);

  const ratio = step / totalSteps;
  const allRows = [
    {
      ballotNumber,
      name: `${playerName}（你）`,
      colorHex: hero.colorHex,
      shownVotes: Math.round(result.playerVotes * ratio),
    },
    ...result.rivals.map((r) => ({
      ballotNumber: r.ballotNumber,
      name: r.name,
      colorHex: r.colorHex,
      shownVotes: Math.round(r.votes * ratio),
    })),
  ].sort((a, b) => a.ballotNumber - b.ballotNumber);

  const done = step >= totalSteps;

  return (
    <main className="game-stage" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div className="clay-card" style={{ maxWidth: 660, width: '100%' }}>
        <span className="clay-pill">📣 即時公開唱票開票中</span>
        <h1 style={{ fontSize: '1.6rem', margin: '0.6rem 0 0.35rem' }}>
          {done ? '🎉 開票完成！' : `「${((step % 3) + 1)} 號一票！」唱票中…`}
        </h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
          開票人員正在高舉每一張選票公開唱票，共有 {result.totalVoters} 位市民投票（含無效票{' '}
          {Math.round(result.invalidVotes * ratio)} 張）。
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', marginBottom: '1.5rem' }}>
          {allRows.map((row) => {
            const pct = Math.min(100, Math.round((row.shownVotes / 550) * 100));
            return (
              <div key={row.ballotNumber}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, marginBottom: '0.25rem' }}>
                  <span>
                    {row.ballotNumber} 號 {row.name}
                  </span>
                  <span>{row.shownVotes} 票</span>
                </div>
                <div
                  style={{
                    height: 28,
                    borderRadius: '999px',
                    background: 'var(--bg-warm)',
                    overflow: 'hidden',
                    boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.1)',
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      borderRadius: '999px',
                      background: row.colorHex,
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {done && (
          <div style={{ textAlign: 'center' }}>
            <button
              type="button"
              className="clay-btn clay-btn--orange"
              onClick={() => {
                sfx.pop();
                onFinishCounting();
              }}
            >
              🏆 查看當選公告與《小小公民證書》 →
            </button>
          </div>
        )}
      </div>
    </main>
  );
};
