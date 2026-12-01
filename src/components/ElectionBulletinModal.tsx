import React, { useEffect, useRef } from 'react';
import { HERO_PRESETS, POLICY_ITEMS } from '../game/data';
import type { GameState } from '../game/types';
import { ClayAvatar } from './ClayAvatar';

interface ElectionBulletinModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
}

export const ElectionBulletinModal: React.FC<ElectionBulletinModalProps> = ({
  open,
  state,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
      dlg.returnValue = '';
    }
  }, [open]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg || 'closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) dlg.close();
    };
    dlg.addEventListener('pointerdown', onDown);
    dlg.addEventListener('pointerup', onUp);
    return () => {
      dlg.removeEventListener('pointerdown', onDown);
      dlg.removeEventListener('pointerup', onUp);
    };
  }, []);

  const hero = HERO_PRESETS.find((h) => h.id === state.heroId) ?? HERO_PRESETS[0];
  const playerPolicies = POLICY_ITEMS.filter((p) =>
    state.selectedPolicies.includes(p.id)
  );

  const rows = [
    {
      ballotNumber: state.ballotNumber,
      name: `${state.playerName}（你）`,
      id: hero.id,
      avatarUrl: hero.avatarUrl,
      bio: hero.bio,
      slogan: hero.tagline,
      policies: playerPolicies.map((p) => `${p.icon} ${p.title}`),
      colorHex: hero.colorHex,
    },
    ...state.rivals.map((r) => ({
      ballotNumber: r.ballotNumber,
      name: r.name,
      id: r.id,
      avatarUrl: r.avatarUrl,
      bio:
        r.id === 'rival-bun'
          ? '寶島饅頭店創辦人、早市美食推廣協會理事長。'
          : '幸福圖書館志工隊長、交通排隊禮貌大使。',
      slogan: r.slogan,
      policies: r.policies && r.policies.length > 0 ? r.policies : [r.slogan],
      colorHex: r.colorHex,
    })),
  ].sort((a, b) => a.ballotNumber - b.ballotNumber);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="bulletin-title"
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = '';
        }
        onClose();
      }}
    >
      <div className="modal-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
          <h1 id="bulletin-title" style={{ fontSize: '1.45rem' }}>
            📰 寶島幸福市・市長選舉公報
          </h1>
          <form method="dialog">
            <button type="submit" className="clay-btn clay-btn--cream" style={{ padding: '0.45rem 1rem' }}>
              ✖ 關閉
            </button>
          </form>
        </div>

        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          真實的臺灣選舉前，選委會會將《選舉公報》送到家家戶戶，讓大家比較每位候選人的號次、學經歷與政見！
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '60dvh', overflowY: 'auto' }}>
          {rows.map((row) => (
            <div
              key={row.ballotNumber}
              style={{
                border: '3px solid #decbb3',
                borderRadius: '18px',
                background: '#fffdf8',
                padding: '0.9rem',
                display: 'grid',
                gridTemplateColumns: '68px 1fr',
                gap: '0.85rem',
                alignItems: 'start',
              }}
            >
              <div style={{ textAlign: 'center' }}>
                <div
                  style={{
                    fontWeight: 900,
                    fontSize: '1.1rem',
                    color: '#fff',
                    background: row.colorHex,
                    borderRadius: '10px',
                    padding: '0.15rem 0.4rem',
                    marginBottom: '0.4rem',
                  }}
                >
                  {row.ballotNumber} 號
                </div>
                <ClayAvatar id={row.id} name={row.name} size={64} avatarUrl={row.avatarUrl} />
              </div>

              <div>
                <h2 style={{ fontSize: '1.1rem', marginBottom: '0.25rem' }}>{row.name}</h2>
                <p style={{ margin: '0 0 0.35rem', fontSize: '0.84rem', color: 'var(--clay-orange-dark)', fontWeight: 700 }}>
                  「{row.slogan}」
                </p>
                <p style={{ margin: '0 0 0.45rem', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  <strong>經歷：</strong>
                  {row.bio}
                </p>
                <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                  <strong>政見：</strong>
                  <ul style={{ margin: '0.25rem 0 0', paddingLeft: '1.2rem' }}>
                    {row.policies.map((pol) => (
                      <li key={pol}>{pol}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </dialog>
  );
};
