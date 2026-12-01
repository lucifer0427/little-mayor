import React, { useEffect, useRef, useState } from 'react';
import { sfx } from '../game/sound';

interface NumberDrawModalProps {
  playerName: string;
  onComplete: (ballotNumber: number) => void;
}

interface DrawEntry {
  id: 'player' | 'uncle' | 'sister';
  name: string;
  isPlayer: boolean;
  number: number | null;
}

function drawBallotNumbers(): [number, number, number] {
  const playerNum = Math.floor(Math.random() * 3) + 1;
  const remaining = [1, 2, 3].filter((n) => n !== playerNum);
  return [playerNum, remaining[0], remaining[1]];
}

export const NumberDrawModal: React.FC<NumberDrawModalProps> = ({
  playerName,
  onComplete,
}) => {
  const [drawing, setDrawing] = useState(false);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [drawnNumber, setDrawnNumber] = useState<number | null>(null);
  const [entries, setEntries] = useState<DrawEntry[]>([
    { id: 'player', name: playerName, isPlayer: true, number: null },
    { id: 'uncle', name: '饅頭伯', isPlayer: false, number: null },
    { id: 'sister', name: '規矩姊', isPlayer: false, number: null },
  ]);

  const drawStartedRef = useRef(false);
  const timeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const drumIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearAllTimers = () => {
    timeoutsRef.current.forEach((t) => clearTimeout(t));
    timeoutsRef.current.clear();
    if (drumIntervalRef.current !== null) {
      clearInterval(drumIntervalRef.current);
      drumIntervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, []);

  const schedule = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timeoutsRef.current.delete(id);
      fn();
    }, ms);
    timeoutsRef.current.add(id);
  };

  const handleDraw = () => {
    if (drawStartedRef.current || drawing || drawnNumber !== null) return;
    drawStartedRef.current = true;
    sfx.unlock();
    sfx.pop();
    setDrawing(true);
    setActiveIdx(0);

    const [playerNum, uncleNum, sisterNum] = drawBallotNumbers();

    drumIntervalRef.current = setInterval(() => {
      sfx.drumRoll();
    }, 150);

    // Reveal 1: Player
    schedule(() => {
      sfx.pop();
      setEntries((prev) =>
        prev.map((item, idx) => (idx === 0 ? { ...item, number: playerNum } : item))
      );
      setActiveIdx(1);
    }, 700);

    // Reveal 2: 饅頭伯
    schedule(() => {
      sfx.pop();
      setEntries((prev) =>
        prev.map((item, idx) => (idx === 1 ? { ...item, number: uncleNum } : item))
      );
      setActiveIdx(2);
    }, 1250);

    // Reveal 3: 規矩姊 & finish
    schedule(() => {
      if (drumIntervalRef.current !== null) {
        clearInterval(drumIntervalRef.current);
        drumIntervalRef.current = null;
      }
      setEntries((prev) =>
        prev.map((item, idx) => (idx === 2 ? { ...item, number: sisterNum } : item))
      );
      setActiveIdx(null);
      setDrawnNumber(playerNum);
      setDrawing(false);
      sfx.fanfare();
    }, 1800);
  };

  return (
    <main
      className="game-stage"
      style={{ justifyContent: 'center', alignItems: 'center', paddingBlock: '2rem' }}
    >
      <style>{`
        @keyframes ballotRattle {
          0%, 100% { transform: rotate(-6deg) scale(1.05); }
          50% { transform: rotate(6deg) scale(1.08); }
        }
        .ballot-tube-rattling {
          animation: ballotRattle 0.22s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .ballot-tube-rattling {
            animation: none !important;
          }
        }
      `}</style>

      <div
        className="clay-card"
        style={{ maxWidth: 540, width: '100%', textAlign: 'center', padding: '2rem 1.5rem' }}
      >
        <span className="clay-pill">🎟️ 步驟 2 / 2：公開號次抽籤</span>
        <h1 style={{ fontSize: '1.75rem', margin: '0.75rem 0 0.5rem' }}>
          選委會號次抽籤儀式
        </h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
          在臺灣，候選人要公開抽出自己的「號次」印在選票與競選彩帶上，1～3 號一人一號，這樣大家才公平喔！
        </p>

        <div
          className={drawing ? 'ballot-tube-rattling' : undefined}
          style={{
            width: 132,
            height: 132,
            margin: '0 auto 1.25rem',
            borderRadius: '36px',
            background: drawnNumber
              ? 'linear-gradient(180deg, #ffe07d, #ffd15c)'
              : 'linear-gradient(180deg, #ff9261, #ff7e47)',
            display: 'grid',
            placeItems: 'center',
            boxShadow: 'var(--clay-shadow-card)',
            transition: 'transform 0.2s ease',
            color: drawnNumber ? 'var(--text-cocoa)' : '#fff',
            fontFamily: 'var(--font-display)',
            fontWeight: 900,
            fontSize: drawnNumber ? '3.1rem' : '2.4rem',
          }}
        >
          {drawing ? '🎲' : drawnNumber ? `${drawnNumber} 號` : '籤筒'}
        </div>

        <div
          aria-live="polite"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '0.6rem',
            marginBottom: '1.4rem',
          }}
        >
          {entries.map((entry, idx) => {
            const isActive = drawing && activeIdx === idx;
            return (
              <div
                key={entry.id}
                style={{
                  padding: '0.7rem 0.5rem',
                  borderRadius: '18px',
                  background: entry.isPlayer ? '#fff4dc' : 'var(--bg-cream)',
                  border: isActive
                    ? '2px solid #ff8c42'
                    : entry.isPlayer
                    ? '2px solid #ffd15c'
                    : '2px solid transparent',
                  boxShadow: 'var(--clay-shadow-card)',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: '0.88rem', marginBottom: '0.25rem' }}>
                  {entry.name}
                  {entry.isPlayer ? '（你）' : ''}
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 900,
                    fontSize: entry.number ? '1.35rem' : '0.85rem',
                    color: entry.number ? 'var(--text-cocoa)' : 'var(--text-muted)',
                  }}
                >
                  {entry.number ? `${entry.number} 號` : isActive ? '抽籤中…' : '等待中'}
                </div>
              </div>
            );
          })}
        </div>

        {drawnNumber === null ? (
          <button
            type="button"
            className="clay-btn clay-btn--orange"
            onClick={handleDraw}
            disabled={drawing}
          >
            {drawing ? '公開唱號抽籤中…' : '✋ 伸手抽出我的號次！'}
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
