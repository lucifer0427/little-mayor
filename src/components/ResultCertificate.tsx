import React from 'react';
import { ENCYCLOPEDIA_ENTRIES, HERO_PRESETS, POLICY_ITEMS } from '../game/data';
import type { ElectionResultData } from '../game/types';
import { ClayAvatar } from './ClayAvatar';

interface ResultCertificateProps {
  playerName: string;
  heroId: string;
  ballotNumber: number;
  integrity: number;
  unlockedCount: number;
  selectedPolicyIds: string[];
  result: ElectionResultData;
  onPlayAgain: () => void;
  onOpenEncyclopedia: () => void;
}

const CONFETTI_PIECES = [
  { left: '6%', delay: '0s', color: '#ff7e47' },
  { left: '14%', delay: '0.35s', color: '#ffd15c' },
  { left: '23%', delay: '0.15s', color: '#52c47c' },
  { left: '34%', delay: '0.55s', color: '#4da6ff' },
  { left: '46%', delay: '0.25s', color: '#ff77a9' },
  { left: '58%', delay: '0.45s', color: '#ffd15c' },
  { left: '69%', delay: '0.1s', color: '#ff7e47' },
  { left: '79%', delay: '0.5s', color: '#52c47c' },
  { left: '88%', delay: '0.2s', color: '#4da6ff' },
  { left: '94%', delay: '0.4s', color: '#ff77a9' },
];

export const ResultCertificate: React.FC<ResultCertificateProps> = ({
  playerName,
  heroId,
  ballotNumber,
  integrity,
  unlockedCount,
  selectedPolicyIds,
  result,
  onPlayAgain,
  onOpenEncyclopedia,
}) => {
  const hero = HERO_PRESETS.find((h) => h.id === heroId) ?? HERO_PRESETS[0];

  const validVotesTotal = Math.max(
    result.playerVotes + result.rivals.reduce((sum, r) => sum + r.votes, 0),
    1
  );

  const voteBreakdown = [
    {
      id: hero.id,
      ballotNumber,
      name: `${playerName}（你）`,
      colorHex: hero.colorHex,
      votes: result.playerVotes,
      isPlayer: true,
    },
    ...result.rivals.map((r) => ({
      id: r.id,
      ballotNumber: r.ballotNumber,
      name: r.name,
      colorHex: r.colorHex,
      votes: r.votes,
      isPlayer: false,
    })),
  ].sort((a, b) => b.votes - a.votes);

  const maxVotes = Math.max(voteBreakdown[0]?.votes ?? 1, 1);
  const pledgedPolicies = POLICY_ITEMS.filter((p) => selectedPolicyIds.includes(p.id));

  return (
    <main className="game-stage" style={{ justifyContent: 'center', alignItems: 'center', paddingBlock: '1.5rem' }}>
      <div
        className="clay-card certificate-card"
        style={{
          position: 'relative',
          overflow: 'hidden',
          maxWidth: 700,
          width: '100%',
          textAlign: 'center',
          border: '6px solid #ffd15c',
          background: 'linear-gradient(180deg, #fffdf9 0%, #fff4e0 100%)',
        }}
      >
        {result.won && (
          <div className="confetti-layer no-print" aria-hidden="true">
            {CONFETTI_PIECES.map((piece, idx) => (
              <span
                key={idx}
                className="confetti-piece"
                style={{
                  left: piece.left,
                  animationDelay: piece.delay,
                  background: piece.color,
                }}
              />
            ))}
          </div>
        )}

        <span className="clay-pill">📜 寶島幸福市・小小公民證書</span>

        <div style={{ display: 'flex', justifyContent: 'center', margin: '1rem 0' }}>
          <ClayAvatar id={hero.id} name={playerName} size={108} avatarUrl={hero.avatarUrl} />
        </div>

        <h1 style={{ fontSize: 'clamp(1.6rem, 1.3rem + 1.4vw, 2.2rem)', marginBottom: '0.4rem' }}>
          {result.won
            ? `🎉 恭喜 ${ballotNumber} 號 ${playerName} 高票當選市長！`
            : `👏 謝謝 ${ballotNumber} 號 ${playerName} 的精采選戰！`}
        </h1>

        <p style={{ fontWeight: 900, color: 'var(--clay-orange-dark)', fontSize: '1.15rem', margin: '0 0 1rem' }}>
          榮獲稱號：「{result.titleAwarded}」
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '0.75rem',
            marginBottom: '1.25rem',
          }}
        >
          <div className="clay-card" style={{ padding: '0.85rem' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>獲得選票</div>
            <strong style={{ fontSize: '1.4rem' }}>{result.playerVotes} 票</strong>
          </div>
          <div className="clay-card" style={{ padding: '0.85rem' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>清廉誠信度</div>
            <strong style={{ fontSize: '1.4rem' }}>{integrity} 分</strong>
          </div>
          <div className="clay-card" style={{ padding: '0.85rem' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>小百科收集</div>
            <strong style={{ fontSize: '1.4rem' }}>
              {unlockedCount} / {ENCYCLOPEDIA_ENTRIES.length}
            </strong>
          </div>
        </div>

        <section
          className="clay-card"
          style={{ padding: '0.95rem 1.1rem', marginBottom: '1rem', textAlign: 'left' }}
        >
          <h2 style={{ fontSize: '1.02rem', marginBottom: '0.6rem' }}>📊 市長選舉最終得票統計</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {voteBreakdown.map((c, idx) => {
              const voteShare = Math.round((c.votes / validVotesTotal) * 100);
              const barPct = Math.max(4, Math.round((c.votes / maxVotes) * 100));
              return (
                <div key={c.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', fontWeight: 800, marginBottom: '0.2rem' }}>
                    <span>
                      {idx === 0 ? '👑 ' : ''}
                      {c.ballotNumber} 號 {c.name}
                    </span>
                    <span>
                      {c.votes} 票（{voteShare}%）
                    </span>
                  </div>
                  <div
                    style={{
                      height: 16,
                      borderRadius: '999px',
                      background: 'var(--bg-warm)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${barPct}%`,
                        height: '100%',
                        borderRadius: '999px',
                        background: c.colorHex,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {pledgedPolicies.length > 0 && (
          <section
            className="clay-card"
            style={{ padding: '0.95rem 1.1rem', marginBottom: '1.15rem', textAlign: 'left' }}
          >
            <h2 style={{ fontSize: '1.02rem', marginBottom: '0.45rem' }}>📝 你的《選舉公報》承諾政見</h2>
            <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.9rem', fontWeight: 700, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {pledgedPolicies.map((p) => (
                <li key={p.id}>
                  {p.icon} {p.title}
                </li>
              ))}
            </ul>
          </section>
        )}

        <p style={{ color: 'var(--text-muted)', marginBottom: '1.4rem' }}>
          {result.won
            ? '民主選舉不只是比賽，更是一起把城市變得更好的開始！接下來請好好實現選舉公報上的承諾喔！'
            : '民主選舉最有風度的地方，就是尊重多數市民的選擇並祝福當選人！你已經是一位超棒的小小公民了！'}
        </p>

        <div className="no-print" style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="clay-btn clay-btn--orange" onClick={onPlayAgain}>
            🔄 再玩一次！挑戰不同角色
          </button>
          <button type="button" className="clay-btn clay-btn--yellow" onClick={onOpenEncyclopedia}>
            📖 回顧《臺灣選舉小百科》
          </button>
          <button
            type="button"
            className="clay-btn clay-btn--blue"
            onClick={() => window.print()}
          >
            列印 / 儲存證書 🖨️
          </button>
        </div>
      </div>
    </main>
  );
};
