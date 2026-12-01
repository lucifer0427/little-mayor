import React, { useState } from 'react';
import { HERO_PRESETS } from '../game/data';
import { sfx } from '../game/sound';
import type { RivalCandidate } from '../game/types';
import { ClayAvatar } from './ClayAvatar';
import { ClaySceneIllustration } from './ClaySceneIllustration';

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
  const [stampedTarget, setStampedTarget] = useState<number | 'outside' | 'double' | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);

  const hero = HERO_PRESETS.find((h) => h.id === heroId) ?? HERO_PRESETS[0];

  const allCandidates = [
    {
      ballotNumber,
      name: playerName,
      id: hero.id,
      avatarUrl: hero.avatarUrl,
      colorHex: hero.colorHex,
      isPlayer: true,
    },
    ...rivals.map((r) => ({
      ballotNumber: r.ballotNumber,
      name: r.name,
      id: r.id,
      avatarUrl: r.avatarUrl,
      colorHex: r.colorHex,
      isPlayer: false,
    })),
  ].sort((a, b) => a.ballotNumber - b.ballotNumber);

  const handleStamp = (target: number | 'outside' | 'double') => {
    sfx.stamp();
    setStampedTarget(target);
    if (target === 'outside') {
      setWarningMsg('⚠️ 哎呀！印章蓋到格子外面了，這樣會變成「無效票」喔！請重新蓋或直接投入票匭體驗。');
    } else if (target === 'double') {
      setWarningMsg('⚠️ 哎呀！同時蓋了兩位候選人，選票只能選 1 人，這樣也會變成「無效票」喔！');
    } else {
      setWarningMsg(null);
    }
  };

  const handleDropBallot = () => {
    if (stampedTarget === null) return;
    sfx.success();
    setStep('dropped');
    setTimeout(() => {
      onCastVote(stampedTarget !== 'outside' && stampedTarget !== 'double');
    }, 900);
  };

  return (
    <main className="game-stage" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div className="clay-card" style={{ maxWidth: 660, width: '100%' }}>
        <div style={{ marginBottom: '0.75rem' }}>
          <ClaySceneIllustration kind="vote" height={116} />
        </div>

        <span className="clay-pill">🗳️ Day 7：投票日（00:00 起禁止任何拉票！）</span>
        <h1 style={{ fontSize: '1.55rem', margin: '0.6rem 0 0.4rem' }}>
          寶島幸福市・第 1 投開票所
        </h1>

        {step === 'checkin' && (
          <div>
            <p style={{ color: 'var(--text-muted)' }}>
              今天是神聖的投票日！請遵守真實的臺灣投票規定：
            </p>
            <ul style={{ margin: '0 0 1rem', paddingLeft: '1.25rem', color: 'var(--text-cocoa)', fontWeight: 700, fontSize: '0.94rem' }}>
              <li>🪪 攜帶「國民身分證、印章、投票通知單」領取市長選票</li>
              <li>📵 不可攜帶手機進入圈票處拍照，也不可撕毀選票</li>
              <li>🤫 投票當天不能穿戴任何候選人背心或傳訊拉票喔！</li>
            </ul>
            <button
              type="button"
              className="clay-btn clay-btn--blue"
              onClick={() => {
                sfx.pop();
                setStep('booth');
              }}
            >
              🪪 完成核對領票，進入秘密圈票處 →
            </button>
          </div>
        )}

        {step === 'booth' && (
          <div>
            <p style={{ color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
              已拉上遮屏布簾（秘密投票）！請使用選委會準備的「投票專用紅印章」，點選 1 位候選人的蓋章格：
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
                {allCandidates.map((c, idx) => {
                  const isStamped =
                    stampedTarget === c.ballotNumber || (stampedTarget === 'double' && idx < 2);
                  return (
                    <button
                      key={c.ballotNumber}
                      type="button"
                      onClick={() => handleStamp(c.ballotNumber)}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '56px 52px 1fr 84px',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.6rem 0.85rem',
                        borderRadius: '14px',
                        border: '2px solid #e2d1bc',
                        background: isStamped ? '#fff1f0' : '#fff',
                        textAlign: 'left',
                      }}
                    >
                      <span style={{ fontWeight: 900, fontSize: '1.15rem' }}>{c.ballotNumber} 號</span>
                      <ClayAvatar id={c.id} name={c.name} size={44} avatarUrl={c.avatarUrl} />
                      <span style={{ fontWeight: 800, fontSize: '1.08rem' }}>
                        {c.name} {c.isPlayer ? '（你）' : ''}
                      </span>
                      <span
                        style={{
                          height: 44,
                          border: '2px dashed #bca893',
                          borderRadius: '10px',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: '1.45rem',
                          color: '#d9363e',
                        }}
                      >
                        {isStamped ? '💮' : '圈選'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="clay-btn clay-btn--cream"
                  style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                  onClick={() => handleStamp('outside')}
                >
                  🧪 測試蓋出格（無效票）
                </button>
                <button
                  type="button"
                  className="clay-btn clay-btn--cream"
                  style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                  onClick={() => handleStamp('double')}
                >
                  🧪 測試蓋兩人（無效票）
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
              已投入票匭！下午 4 點投票結束，即將開始公開唱票開票…
            </p>
          </div>
        )}
      </div>
    </main>
  );
};
