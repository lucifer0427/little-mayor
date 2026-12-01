import React, { useState } from 'react';
import { HERO_PRESETS } from '../game/data';
import { sfx } from '../game/sound';
import type { RivalCandidate } from '../game/types';

interface VotingBoothProps {
  playerName: string;
  heroId: string;
  ballotNumber: number;
  rivals: RivalCandidate[];
  onCastVote: (valid: boolean) => void;
}

export const VotingBooth: React.FC<VotingBoothProps> = ({
  playerName,
  heroId,
  ballotNumber,
  rivals,
  onCastVote,
}) => {
  const [step, setStep] = useState<'checkin' | 'booth' | 'dropped'>('checkin');
  const [stampedTarget, setStampedTarget] = useState<number | 'outside' | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);

  const hero = HERO_PRESETS.find((h) => h.id === heroId) ?? HERO_PRESETS[0];

  const allCandidates = [
    {
      ballotNumber,
      name: playerName,
      colorHex: hero.colorHex,
      isPlayer: true,
    },
    ...rivals.map((r) => ({
      ballotNumber: r.ballotNumber,
      name: r.name,
      colorHex: r.colorHex,
      isPlayer: false,
    })),
  ].sort((a, b) => a.ballotNumber - b.ballotNumber);

  const handleStamp = (target: number | 'outside') => {
    sfx.stamp();
    setStampedTarget(target);
    if (target === 'outside') {
      setWarningMsg('⚠️ 哎呀！印章蓋到格子外面了，這樣會變成「無效票」喔！要重蓋或直接投嗎？');
    } else {
      setWarningMsg(null);
    }
  };

  const handleDropBallot = () => {
    if (stampedTarget === null) return;
    sfx.success();
    setStep('dropped');
    setTimeout(() => {
      onCastVote(stampedTarget !== 'outside');
    }, 900);
  };

  return (
    <main className="game-stage" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div className="clay-card" style={{ maxWidth: 640, width: '100%' }}>
        <span className="clay-pill">🗳️ Day 7：投票日（禁止拉票！）</span>
        <h1 style={{ fontSize: '1.55rem', margin: '0.6rem 0 0.4rem' }}>
          寶島幸福市・投開票所
        </h1>

        {step === 'checkin' && (
          <div>
            <p style={{ color: 'var(--text-muted)' }}>
              今天是神聖的投票日！所有候選人和民眾都不可以再拉票或傳助選訊息喔。
              請先出示你的「身分證、印章與投票通知單」領取市長選票！
            </p>
            <button
              type="button"
              className="clay-btn clay-btn--blue"
              onClick={() => {
                sfx.pop();
                setStep('booth');
              }}
            >
              🪪 領取選票，進入秘密投票遮屏 →
            </button>
          </div>
        )}

        {step === 'booth' && (
          <div>
            <p style={{ color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
              已拉上遮屏布簾（秘密投票）！請點擊你要支持的候選人「蓋章格」，使用選舉專用私章蓋印：
            </p>

            <div
              style={{
                border: '3px solid #d9c5ae',
                borderRadius: '18px',
                background: '#fffdf7',
                padding: '1rem',
                marginBottom: '1rem',
              }}
            >
              <div style={{ textAlign: 'center', fontWeight: 900, marginBottom: '0.75rem' }}>
                寶島幸福市市長選舉選票
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {allCandidates.map((c) => {
                  const isStamped = stampedTarget === c.ballotNumber;
                  return (
                    <button
                      key={c.ballotNumber}
                      type="button"
                      onClick={() => handleStamp(c.ballotNumber)}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '64px 1fr 84px',
                        alignItems: 'center',
                        padding: '0.65rem 0.85rem',
                        borderRadius: '14px',
                        border: '2px solid #e2d1bc',
                        background: isStamped ? '#fff1f0' : '#fff',
                        textAlign: 'left',
                      }}
                    >
                      <span style={{ fontWeight: 900, fontSize: '1.2rem' }}>{c.ballotNumber} 號</span>
                      <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>
                        {c.name} {c.isPlayer ? '（你）' : ''}
                      </span>
                      <span
                        style={{
                          height: 44,
                          border: '2px dashed #bca893',
                          borderRadius: '10px',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: '1.5rem',
                          color: '#d9363e',
                        }}
                      >
                        {isStamped ? '💮' : '蓋章'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div style={{ marginTop: '0.75rem', textAlign: 'right' }}>
                <button
                  type="button"
                  className="clay-btn clay-btn--cream"
                  style={{ fontSize: '0.82rem', padding: '0.35rem 0.8rem' }}
                  onClick={() => handleStamp('outside')}
                >
                  🧪 測試蓋到格子外面（體驗無效票規則）
                </button>
              </div>
            </div>

            {warningMsg && (
              <div
                role="alert"
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '14px',
                  background: '#ffe6e6',
                  fontWeight: 700,
                  marginBottom: '0.85rem',
                }}
              >
                {warningMsg}
              </div>
            )}

            <button
              type="button"
              className="clay-btn clay-btn--orange"
              disabled={stampedTarget === null}
              onClick={handleDropBallot}
            >
              📥 將選票對摺投入票匭！
            </button>
          </div>
        )}

        {step === 'dropped' && (
          <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
            <div style={{ fontSize: '3rem' }}>🗳️✨</div>
            <p style={{ fontWeight: 900, fontSize: '1.2rem' }}>
              已投入票匭！即將開始公開唱票開票…
            </p>
          </div>
        )}
      </div>
    </main>
  );
};
