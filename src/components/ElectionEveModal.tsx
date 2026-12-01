import React from 'react';
import { sfx } from '../game/sound';
import { ClaySceneIllustration } from './ClaySceneIllustration';

interface ElectionEveModalProps {
  playerName: string;
  ballotNumber: number;
  onFinishEve: (bonus: number) => void;
}

const SPEECH_OPTIONS = [
  {
    id: 'warm',
    label: '感謝每一位鄉親與志工，我會用雙手把幸福帶進每個社區！',
    bonus: 5,
    tone: '溫暖感人，全場揮舞螢光棒大喊加油！',
  },
  {
    id: 'promise',
    label: '明天請投給重視公園、安全人行道與清廉政治的我們！',
    bonus: 6,
    tone: '條理分明，獲得家長與青年熱烈掌聲！',
  },
  {
    id: 'respect',
    label: '不管明天誰當選，我們都是愛這座城市的鄰居，一起讓城市更好！',
    bonus: 7,
    tone: '展現超高民主風度，全場歡呼聲不斷！',
  },
];

export const ElectionEveModal: React.FC<ElectionEveModalProps> = ({
  playerName,
  ballotNumber,
  onFinishEve,
}) => {
  return (
    <main className="game-stage" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div
        className="clay-card"
        style={{
          maxWidth: 640,
          width: '100%',
          background: 'linear-gradient(180deg, #2b2f55 0%, #3d386b 100%)',
          color: '#fff',
        }}
      >
        <div style={{ marginBottom: '0.85rem' }}>
          <ClaySceneIllustration kind="eve" height={124} />
        </div>
        <span className="clay-pill" style={{ background: '#ffd15c', color: '#3d2c2e' }}>
          🌙 Day 6 晚上：選前之夜大造勢
        </span>
        <h1 style={{ fontSize: '1.65rem', margin: '0.75rem 0 0.5rem' }}>
          寶島幸福市・選前之夜舞台
        </h1>
        <p style={{ color: '#e5e7ff', marginBottom: '1.25rem' }}>
          夜市燈海亮起，廣場擠滿了支持者！依法晚會將在晚上 10 點準時結束，輪到 {ballotNumber} 號{' '}
          {playerName} 發表最後一段演說了！
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {SPEECH_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className="clay-btn clay-btn--yellow"
              style={{
                justifyContent: 'flex-start',
                textAlign: 'left',
                borderRadius: '18px',
                padding: '0.95rem 1.15rem',
              }}
              onClick={() => {
                sfx.fanfare();
                onFinishEve(opt.bonus);
              }}
            >
              🎤 {opt.label}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
};
