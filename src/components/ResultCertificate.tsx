import React from 'react';
import { HERO_PRESETS } from '../game/data';
import type { ElectionResultData } from '../game/types';
import { ClayAvatar } from './ClayAvatar';

interface ResultCertificateProps {
  playerName: string;
  heroId: string;
  ballotNumber: number;
  integrity: number;
  unlockedCount: number;
  result: ElectionResultData;
  onPlayAgain: () => void;
  onOpenEncyclopedia: () => void;
}

export const ResultCertificate: React.FC<ResultCertificateProps> = ({
  playerName,
  heroId,
  ballotNumber,
  integrity,
  unlockedCount,
  result,
  onPlayAgain,
  onOpenEncyclopedia,
}) => {
  const hero = HERO_PRESETS.find((h) => h.id === heroId) ?? HERO_PRESETS[0];

  return (
    <main className="game-stage" style={{ justifyContent: 'center', alignItems: 'center', paddingBlock: '1.5rem' }}>
      <div
        className="clay-card"
        style={{
          maxWidth: 680,
          width: '100%',
          textAlign: 'center',
          border: '6px solid #ffd15c',
          background: 'linear-gradient(180deg, #fffdf9 0%, #fff4e0 100%)',
        }}
      >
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
            <strong style={{ fontSize: '1.4rem' }}>{unlockedCount} / 8</strong>
          </div>
        </div>

        <p style={{ color: 'var(--text-muted)', marginBottom: '1.4rem' }}>
          {result.won
            ? '民主選舉不只是比賽，更是一起把城市變得更好的開始！接下來請好好實現選舉公報上的承諾喔！'
            : '民主選舉最有風度的地方，就是尊重多數市民的選擇並祝福當選人！你已經是一位超棒的小小公民了！'}
        </p>

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="clay-btn clay-btn--orange" onClick={onPlayAgain}>
            🔄 再玩一次！挑戰不同角色
          </button>
          <button type="button" className="clay-btn clay-btn--yellow" onClick={onOpenEncyclopedia}>
            📖 回顧《臺灣選舉小百科》
          </button>
        </div>
      </div>
    </main>
  );
};
