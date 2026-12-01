import React, { useEffect, useRef } from 'react';
import { ENCYCLOPEDIA_ENTRIES } from '../game/data';

interface CivicEncyclopediaProps {
  open: boolean;
  unlockedIds: string[];
  onClose: () => void;
}

export const CivicEncyclopedia: React.FC<CivicEncyclopediaProps> = ({
  open,
  unlockedIds,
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

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="encyclopedia-title"
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = '';
        }
        onClose();
      }}
    >
      <div className="modal-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
          <h1 id="encyclopedia-title" style={{ fontSize: '1.45rem' }}>
            📖 臺灣選舉小百科（{unlockedIds.length}/{ENCYCLOPEDIA_ENTRIES.length}）
          </h1>
          <form method="dialog">
            <button type="submit" className="clay-btn clay-btn--cream" style={{ padding: '0.45rem 1rem' }}>
              ✖ 關閉
            </button>
          </form>
        </div>

        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
          在「寶島幸福市」跑行程與經歷選戰事件，就會解鎖更多臺灣民主小知識喔！
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', overflowY: 'auto', maxHeight: '60dvh', paddingRight: '0.25rem' }}>
          {ENCYCLOPEDIA_ENTRIES.map((entry) => {
            const unlocked = unlockedIds.includes(entry.id);
            return (
              <article
                key={entry.id}
                className="clay-card"
                style={{
                  padding: '0.95rem 1.1rem',
                  background: unlocked ? '#fff' : '#f3ece2',
                  opacity: unlocked ? 1 : 0.72,
                }}
              >
                <h2 style={{ fontSize: '1.08rem', marginBottom: '0.3rem' }}>
                  {unlocked ? `${entry.icon} ${entry.title}` : `🔒 ${entry.title}（尚未解鎖）`}
                </h2>
                <p style={{ margin: '0 0 0.35rem', fontWeight: 700, fontSize: '0.9rem', color: 'var(--clay-orange-dark)' }}>
                  {entry.summary}
                </p>
                {unlocked && (
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-cocoa)' }}>
                    {entry.detail}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </dialog>
  );
};
