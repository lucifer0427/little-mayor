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
  const prevRatio = Math.max(0, step - 1) / totalSteps;
  const allRows = [
    {
      ballotNumber,
      name: `${playerName}（你）`,
      colorHex: hero.colorHex,
      finalVotes: result.playerVotes,
      shownVotes: Math.round(result.playerVotes * ratio),
      stepDelta:
        Math.round(result.playerVotes * ratio) - Math.round(result.playerVotes * prevRatio),
    },
    ...result.rivals.map((r) => ({
      ballotNumber: r.ballotNumber,
      name: r.name,
      colorHex: r.colorHex,
      finalVotes: r.votes,
      shownVotes: Math.round(r.votes * ratio),
      stepDelta: Math.round(r.votes * ratio) - Math.round(r.votes * prevRatio),
    })),
  ].sort((a, b) => a.ballotNumber - b.ballotNumber);

  const maxCandidateVotes = Math.max(
    result.playerVotes,
    ...result.rivals.map((r) => r.votes),
    1
  );

  const done = step >= totalSteps;

  const chantText = (() => {
    if (done) return '🎉 開票完成！';
    if (step === 0) return '📣 準備公開唱票…';
    const sortedByDelta = [...allRows].sort((a, b) => b.stepDelta - a.stepDelta);
    const topDelta = sortedByDelta[0]?.stepDelta ?? 0;
    const leaders = sortedByDelta.filter((r) => r.stepDelta === topDelta);
    const chosen = leaders[step % leaders.length] ?? allRows[0];
    return `「${chosen.ballotNumber} 號 ${chosen.name} 一票！」唱票中…`;
  })();

  return (
    <main className="game-stage" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div className="clay-card" style={{ maxWidth: 660, width: '100%' }}>
        <span className="clay-pill">📣 即時公開唱票開票中</span>
        <h1 style={{ fontSize: '1.6rem', margin: '0.6rem 0 0.35rem' }}>
          {chantText}
        </h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
          開票人員正在高舉每一張選票公開唱票，共有 {result.totalVoters} 位市民投票（含無效票{' '}
          {Math.round(result.invalidVotes * ratio)} 張）。
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', marginBottom: '1.5rem' }}>
          {allRows.map((row) => {
            const pct = Math.min(100, Math.round((row.shownVotes / maxCandidateVotes) * 100));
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

        <div style={{ textAlign: 'center', display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {!done ? (
            <button
              type="button"
              className="clay-btn clay-btn--cream"
              onClick={() => {
                sfx.pop();
                setStep(totalSteps);
              }}
            >
              快轉開票 ⏩
            </button>
          ) : (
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
          )}
        </div>
      </div>
    </main>
  );
};
