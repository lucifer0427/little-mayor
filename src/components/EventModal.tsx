import React, { useEffect, useRef, useState } from 'react';
import { sfx } from '../game/sound';
import type { ChoiceOption, ElectionEvent } from '../game/types';
import { ClaySceneIllustration, type ClaySceneKind } from './ClaySceneIllustration';

interface EventModalProps {
  event: ElectionEvent | null;
  onResolve: (choice: ChoiceOption) => void;
}

function getSceneKindForEvent(id: string): ClaySceneKind {
  if (id.startsWith('temple')) return 'temple';
  if (id.startsWith('school')) return 'school';
  if (id.startsWith('tv')) return 'tv';
  if (id.startsWith('station')) return 'station';
  if (id.startsWith('nightmarket')) return 'nightmarket';
  if (id.includes('bribe')) return 'bribe';
  if (id.includes('fakenews')) return 'fakenews';
  if (id.includes('rain')) return 'rain';
  return 'street';
}

export const EventModal: React.FC<EventModalProps> = ({ event, onResolve }) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<ChoiceOption | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (event) {
      setSelectedChoice(null);
      if (!dlg.open) {
        dlg.showModal();
      }
    } else if (dlg.open) {
      dlg.close();
      dlg.returnValue = '';
    }
  }, [event]);

  if (!event) {
    return <dialog ref={dialogRef} aria-label="事件對話框" />;
  }

  return (
    <dialog
      ref={dialogRef}
      closedby="none"
      aria-labelledby="event-dialog-title"
      onCancel={(e) => e.preventDefault()}
    >
      <div className="modal-body">
        <ClaySceneIllustration kind={getSceneKindForEvent(event.id)} height={132} />

        <div>
          <span className="clay-pill">📣 {event.badge}</span>
          <h1 id="event-dialog-title" style={{ fontSize: '1.45rem', marginTop: '0.5rem' }}>
            {event.title}
          </h1>
        </div>

        <p style={{ margin: 0, fontSize: '1.02rem', color: 'var(--text-cocoa)' }}>
          {event.description}
        </p>

        {!selectedChoice ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {event.choices.map((choice, idx) => (
              <button
                key={choice.id}
                type="button"
                autoFocus={idx === 0}
                className="clay-btn clay-btn--cream"
                style={{
                  justifyContent: 'flex-start',
                  textAlign: 'left',
                  borderRadius: '18px',
                  padding: '0.9rem 1.1rem',
                }}
                onClick={() => {
                  const isBad = (choice.delta.integrity ?? 0) < 0;
                  if (isBad) sfx.error();
                  else sfx.success();
                  setSelectedChoice(choice);
                }}
              >
                <span>👉 {choice.label}</span>
              </button>
            ))}
          </div>
        ) : (
          <div
            style={{
              padding: '1rem',
              borderRadius: '20px',
              background: '#fff3de',
              boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.06)',
            }}
          >
            <p style={{ margin: '0 0 0.65rem', fontWeight: 700 }}>{selectedChoice.feedback}</p>
            {(() => {
              const d = selectedChoice.delta;
              const approvalDelta = Math.round(
                (d.family ?? 0) * 0.36 + (d.elder ?? 0) * 0.34 + (d.youth ?? 0) * 0.3
              );
              const chips: Array<{ label: string; positive: boolean }> = [];
              if (approvalDelta !== 0) {
                chips.push({
                  label: `📊 支持度 ${approvalDelta > 0 ? '+' : ''}${approvalDelta}%`,
                  positive: approvalDelta > 0,
                });
              }
              if (d.integrity) {
                chips.push({
                  label: `⭐ 誠信 ${d.integrity > 0 ? '+' : ''}${d.integrity}`,
                  positive: d.integrity > 0,
                });
              }
              if (d.money) {
                chips.push({
                  label: `💰 經費 ${d.money > 0 ? '+' : '-'}$${Math.abs(d.money).toLocaleString()}`,
                  positive: d.money > 0,
                });
              }
              if (d.energy) {
                chips.push({
                  label: `⚡ 活力 ${d.energy > 0 ? '+' : ''}${d.energy}`,
                  positive: d.energy > 0,
                });
              }
              if (chips.length === 0) return null;
              return (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.45rem',
                    marginBottom: '0.85rem',
                  }}
                >
                  {chips.map((chip) => (
                    <span
                      key={chip.label}
                      className="stat-chip"
                      style={{
                        fontSize: '0.84rem',
                        background: chip.positive ? '#e8f9ee' : '#ffe8e8',
                        color: chip.positive ? '#1f703d' : '#a82026',
                      }}
                    >
                      {chip.label}
                    </span>
                  ))}
                </div>
              );
            })()}
            <button
              type="button"
              autoFocus
              className="clay-btn clay-btn--green"
              onClick={() => {
                sfx.pop();
                onResolve(selectedChoice);
              }}
            >
              繼續選戰 →
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
};
