import React from 'react';
import { HERO_PRESETS, INITIAL_RIVALS } from '../game/data';
import type { GameState } from '../game/types';
import { ClayAvatar } from './ClayAvatar';

interface TitleScreenProps {
  savedGame: GameState | null;
  onResumeSaved: () => void;
  onStartNew: () => void;
  onOpenEncyclopedia: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  savedGame,
  onResumeSaved,
  onStartNew,
  onOpenEncyclopedia,
}) => {
  return (
    <main
      className="game-stage"
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        textAlign: 'center',
        paddingBlock: '2rem',
      }}
    >
      <div className="clay-card" style={{ maxWidth: 700, width: '100%', padding: '2.1rem 1.75rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '0.75rem',
            marginBottom: '0.85rem',
            flexWrap: 'wrap',
          }}
        >
          {HERO_PRESETS.map((hero, idx) => (
            <div
              key={hero.id}
              className="float-slow"
              style={{ animationDelay: `${idx * 0.35}s` }}
            >
              <ClayAvatar
                id={hero.id}
                name={hero.defaultName}
                size={84}
                avatarUrl={hero.avatarUrl}
              />
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '0.85rem',
            marginBottom: '1.1rem',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '0.85rem', fontWeight: 900, color: 'var(--text-muted)' }}>
            ⚔️ 競選對手：
          </span>
          {INITIAL_RIVALS.map((rival) => (
            <div
              key={rival.id}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.35rem 0.75rem',
                borderRadius: '999px',
                background: 'var(--bg-cream)',
                boxShadow: 'inset 0 -2px 4px rgba(193,155,118,0.25)',
                fontWeight: 800,
                fontSize: '0.88rem',
              }}
            >
              <ClayAvatar id={rival.id} name={rival.name} size={40} avatarUrl={rival.avatarUrl} />
              <span>{rival.name}</span>
            </div>
          ))}
        </div>

        <p className="clay-pill" style={{ margin: '0 auto 0.75rem' }}>
          🗳️ 國小民主素養 × 3D 黏土城市模擬遊戲
        </p>

        <h1
          style={{
            fontSize: 'clamp(2rem, 1.4rem + 2.5vw, 3.1rem)',
            fontWeight: 900,
            color: 'var(--text-cocoa)',
            marginBottom: '0.65rem',
          }}
        >
          小小市長大作戰
        </h1>

        <p
          style={{
            fontSize: '1.08rem',
            color: 'var(--text-muted)',
            maxWidth: 520,
            margin: '0 auto 1.65rem',
          }}
        >
          歡迎來到「寶島幸福市」！從抽號次、發競選面紙、開宣傳車掃街、廟口開講，到進投票所秘密投票與即時唱票開票，一起體驗臺灣最道地的民主選戰吧！
        </p>

        <div style={{ display: 'flex', gap: '0.85rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          {savedGame && (
            <button
              type="button"
              className="clay-btn clay-btn--green"
              style={{ fontSize: '1.15rem', padding: '0.9rem 2rem' }}
              onClick={onResumeSaved}
            >
              ▶️ 繼續選戰（第 {savedGame.day} 天・{savedGame.playerName}）
            </button>
          )}
          <button
            type="button"
            className="clay-btn clay-btn--orange"
            style={{ fontSize: '1.15rem', padding: '0.9rem 2rem' }}
            onClick={onStartNew}
          >
            🚀 {savedGame ? '重新登記參選' : '登記參選！開始遊戲'}
          </button>
          <button
            type="button"
            className="clay-btn clay-btn--yellow"
            onClick={onOpenEncyclopedia}
          >
            📖 《臺灣選舉小百科》
          </button>
        </div>
      </div>
    </main>
  );
};
