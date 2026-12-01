import React from 'react';
import { ENCYCLOPEDIA_ENTRIES, HERO_PRESETS } from '../game/data';
import { calculateApproval } from '../game/engine';
import type { GameState } from '../game/types';
import { ClayAvatar } from './ClayAvatar';

interface HudBarProps {
  state: GameState;
  muted: boolean;
  onToggleMute: () => void;
  onOpenEncyclopedia: () => void;
  onOpenBulletin: () => void;
}

export const HudBar: React.FC<HudBarProps> = ({
  state,
  muted,
  onToggleMute,
  onOpenEncyclopedia,
  onOpenBulletin,
}) => {
  const hero = HERO_PRESETS.find((h) => h.id === state.heroId) ?? HERO_PRESETS[0];
  const approval = calculateApproval(state.support, state.integrity);

  return (
    <header className="hud-bar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <ClayAvatar id={hero.id} name={state.playerName} size={52} avatarUrl={hero.avatarUrl} />
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
            <span
              className="clay-pill"
              style={{
                background: hero.colorHex,
                color: '#fff',
                boxShadow: 'none',
              }}
            >
              {state.ballotNumber} 號
            </span>
            <strong style={{ fontSize: '1.08rem', fontFamily: 'var(--font-display)' }}>
              {state.playerName} 候選人
            </strong>
          </div>
          <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 700 }}>
            第 {state.day} / {state.maxDays} 天・🎯 行動 {state.ap}/{state.maxAp}
          </div>
        </div>
      </div>

      <div className="hud-stats" aria-label="競選狀態指標">
        <span className="stat-chip" title="整體支持度">
          📊 支持度 {approval}%
        </span>
        <span className="stat-chip" title="候選人活力">
          ⚡ 活力 {state.energy}
        </span>
        <span className="stat-chip" title="合法競選經費">
          💰 ${state.money.toLocaleString()}
        </span>
        <span className="stat-chip" title="清廉誠信度">
          ⭐ 誠信 {state.integrity}
        </span>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="clay-btn clay-btn--blue"
          style={{ padding: '0.5rem 0.95rem', fontSize: '0.9rem' }}
          onClick={onOpenBulletin}
        >
          📰 選舉公報
        </button>
        <button
          type="button"
          className="clay-btn clay-btn--yellow"
          style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
          onClick={onOpenEncyclopedia}
        >
          📖 選舉小百科 ({state.unlockedEncyclopedia.length}/{ENCYCLOPEDIA_ENTRIES.length})
        </button>
        <button
          type="button"
          className="clay-btn clay-btn--cream"
          style={{ padding: '0.5rem 0.9rem', fontSize: '0.9rem' }}
          onClick={onToggleMute}
          aria-label={muted ? '開啟音效' : '關閉音效'}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </div>
    </header>
  );
};
