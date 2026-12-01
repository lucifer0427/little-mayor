import React, { useState } from 'react';
import { HERO_PRESETS, POLICY_ITEMS } from '../game/data';
import { sfx } from '../game/sound';
import { ClayAvatar } from './ClayAvatar';

interface CandidateSetupProps {
  initialHeroId: string;
  initialName: string;
  initialPolicies: string[];
  onConfirm: (heroId: string, name: string, policies: string[]) => void;
}

export const CandidateSetup: React.FC<CandidateSetupProps> = ({
  initialHeroId,
  initialName,
  initialPolicies,
  onConfirm,
}) => {
  const [heroId, setHeroId] = useState(initialHeroId);
  const [name, setName] = useState(initialName);
  const [selectedPolicies, setSelectedPolicies] = useState<string[]>(initialPolicies);

  const handleSelectHero = (id: string, defaultName: string) => {
    sfx.pop();
    setHeroId(id);
    setName(defaultName);
  };

  const togglePolicy = (id: string) => {
    sfx.pop();
    setSelectedPolicies((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const canSubmit = name.trim().length > 0 && selectedPolicies.length === 3;

  return (
    <main className="game-stage" style={{ paddingBlock: '1.5rem' }}>
      <div className="clay-card" style={{ maxWidth: 960, margin: '0 auto', width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
          <div>
            <span className="clay-pill">📝 步驟 1 / 2：登記參選與選舉公報</span>
            <h1 style={{ fontSize: 'clamp(1.5rem, 1.2rem + 1.2vw, 2.1rem)', marginTop: '0.4rem' }}>
              打造你的小市長候選人
            </h1>
          </div>
        </div>

        <section style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>1. 選擇你的 3D 黏土主角</h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '0.75rem',
            }}
          >
            {HERO_PRESETS.map((hero) => {
              const selected = hero.id === heroId;
              return (
                <button
                  key={hero.id}
                  type="button"
                  onClick={() => handleSelectHero(hero.id, hero.defaultName)}
                  aria-pressed={selected}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    padding: '1rem',
                    borderRadius: '22px',
                    background: selected ? '#fff3de' : 'var(--bg-cream)',
                    boxShadow: selected
                      ? `0 0 0 3px ${hero.colorHex}, var(--clay-shadow-card)`
                      : 'var(--clay-shadow-card)',
                    gap: '0.45rem',
                  }}
                >
                  <ClayAvatar
                    id={hero.id}
                    name={hero.defaultName}
                    size={76}
                    avatarUrl={hero.avatarUrl}
                  />
                  <strong style={{ fontSize: '1.08rem' }}>
                    {hero.defaultName}（{hero.nickname}）
                  </strong>
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    {hero.tagline}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section style={{ marginBottom: '1.5rem' }}>
          <label
            htmlFor="candidate-name-input"
            style={{ display: 'block', fontWeight: 900, fontSize: '1.1rem', marginBottom: '0.4rem' }}
          >
            2. 填寫候選人名字（將印在選票與選舉公報上）
          </label>
          <input
            id="candidate-name-input"
            type="text"
            maxLength={10}
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{
              width: '100%',
              maxWidth: 320,
              padding: '0.65rem 1rem',
              borderRadius: '14px',
              border: '2px solid #e7d6c1',
              fontSize: '1.05rem',
              fontWeight: 700,
              fontFamily: 'var(--font-display)',
              background: '#fff',
              color: 'var(--text-cocoa)',
            }}
          />
        </section>

        <section style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.15rem', marginBottom: '0.35rem' }}>
            3. 挑選 3 項《選舉公報》核心政見（已選 {selectedPolicies.length}/3）
          </h2>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            不同的政見會吸引親子家庭、長輩鄉親或青年上班族的支持喔！
          </p>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '0.75rem',
            }}
          >
            {POLICY_ITEMS.map((policy) => {
              const checked = selectedPolicies.includes(policy.id);
              return (
                <button
                  key={policy.id}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => togglePolicy(policy.id)}
                  style={{
                    textAlign: 'left',
                    padding: '0.85rem 1rem',
                    borderRadius: '18px',
                    background: checked ? '#e8f9ee' : 'var(--bg-cream)',
                    boxShadow: checked
                      ? '0 0 0 3px var(--clay-green), var(--clay-shadow-card)'
                      : 'var(--clay-shadow-card)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.3rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '1rem' }}>
                      {policy.icon} {policy.title}
                    </strong>
                    <span>{checked ? '✅' : '⬜'}</span>
                  </div>
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    {policy.summary}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="clay-btn clay-btn--orange"
            disabled={!canSubmit}
            onClick={() => {
              sfx.success();
              onConfirm(heroId, name.trim(), selectedPolicies);
            }}
          >
            🎟️ 完成登記！去抽候選人號次 →
          </button>
        </div>
      </div>
    </main>
  );
};
