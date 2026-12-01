import React, { useState } from 'react';
import { sfx } from '../game/sound';

interface NumberDrawModalProps {
  playerName: string;
  onComplete: (ballotNumber: number) => void;
}

export const NumberDrawModal: React.FC<NumberDrawModalProps> = ({
  playerName,
  onComplete,
}) => {
  const [drawing, setDrawing] = useState(false);
  const [drawnNumber, setDrawnNumber] = useState<number | null>(null);

  const handleDraw = () => {
    if (drawing || drawnNumber !== null) return;
    sfx.pop();
    setDrawing(true);
    setTimeout(() => {
      const picked = Math.floor(Math.random() * 3) + 1;
      setDrawnNumber(picked);
      setDrawing(false);
      sfx.fanfare();
    }, 900);
  };

  return (
    <main
      className="game-stage"
      style={{ justifyContent: 'center', alignItems: 'center', paddingBlock: '2rem' }}
    >
      <div
        className="clay-card"
        style={{ maxWidth: 520, width: '100%', textAlign: 'center', padding: '2rem 1.5rem' }}
      >
        <span className="clay-pill">🎟️ 步驟 2 / 2：公開號次抽籤</span>
        <h1 style={{ fontSize: '1.75rem', margin: '0.75rem 0 0.5rem' }}>
          選委會號次抽籤儀式
        </h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          在臺灣，候選人要公開抽出自己的「號次」印在選票與競選彩帶上，這樣大家才公平喔！
        </p>

        <div
          style={{
            width: 140,
            height: 140,
            margin: '0 auto 1.5rem',
            borderRadius: '36px',
            background: drawnNumber
              ? 'linear-gradient(180deg, #ffe07d, #ffd15c)'
              : 'linear-gradient(180deg, #ff9261, #ff7e47)',
            display: 'grid',
            placeItems: 'center',
            boxShadow: 'var(--clay-shadow-card)',
            transform: drawing ? 'rotate(-8deg) scale(1.06)' : 'none',
            transition: 'transform 0.2s ease',
            color: drawnNumber ? 'var(--text-cocoa)' : '#fff',
            fontFamily: 'var(--font-display)',
            fontWeight: 900,
            fontSize: drawnNumber ? '3.4rem' : '2.6rem',
          }}
        >
          {drawing ? '🎲' : drawnNumber ? `${drawnNumber} 號` : '籤筒'}
        </div>

        {drawnNumber === null ? (
          <button
            type="button"
            className="clay-btn clay-btn--orange"
            onClick={handleDraw}
            disabled={drawing}
          >
            {drawing ? '搖晃籤筒中…' : '✋ 伸手抽出我的號次！'}
          </button>
        ) : (
          <div>
            <p style={{ fontWeight: 900, fontSize: '1.15rem', marginBottom: '1rem' }}>
              🎉 恭喜 {playerName} 抽中「{drawnNumber} 號」！快披上競選彩帶出發吧！
            </p>
            <button
              type="button"
              className="clay-btn clay-btn--green"
              onClick={() => {
                sfx.pop();
                onComplete(drawnNumber);
              }}
            >
              🏙️ 進入「寶島幸福市」開始選戰 →
            </button>
          </div>
        )}
      </div>
    </main>
  );
};
