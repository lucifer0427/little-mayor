import React from 'react';

export type ClaySceneKind =
  | 'market'
  | 'street'
  | 'temple'
  | 'school'
  | 'tv'
  | 'station'
  | 'nightmarket'
  | 'eve'
  | 'vote'
  | 'draw'
  | 'bribe'
  | 'fakenews'
  | 'rain';

interface ClaySceneIllustrationProps {
  kind: ClaySceneKind;
  height?: number;
}

export const ClaySceneIllustration: React.FC<ClaySceneIllustrationProps> = ({
  kind,
  height = 148,
}) => {
  const palettes: Record<ClaySceneKind, { bg1: string; bg2: string; badge: string }> = {
    market: { bg1: '#FFF2DC', bg2: '#FFE0B5', badge: '🥬 傳統早市拜票' },
    street: { bg1: '#E5F4FF', bg2: '#C7E6FF', badge: '🚐 宣傳車掃街' },
    temple: { bg1: '#FFEBE6', bg2: '#FFD1C7', badge: '🏯 媽祖廟口開講' },
    school: { bg1: '#E8F9EE', bg2: '#C6F0D5', badge: '🏫 幸福國小通學路' },
    tv: { bg1: '#ECEBFF', bg2: '#D5D2FF', badge: '📺 市民電視台辯論' },
    station: { bg1: '#E5F7FF', bg2: '#C2EBFF', badge: '🚆 幸福車站通勤潮' },
    nightmarket: { bg1: '#2D2752', bg2: '#463775', badge: '🏮 寶島觀光夜市' },
    eve: { bg1: '#23284B', bg2: '#3B346E', badge: '🌙 選前之夜大造勢' },
    vote: { bg1: '#FFF6E3', bg2: '#FFE5B4', badge: '🗳️ 秘密投票所' },
    draw: { bg1: '#FFF2E8', bg2: '#FFD9BD', badge: '🎟️ 選委會號次抽籤' },
    bribe: { bg1: '#FFE9E9', bg2: '#FFC9C9', badge: '🚫 反賄選防線' },
    fakenews: { bg1: '#EEF2FF', bg2: '#D7E0FF', badge: '🔍 媒體識讀查證' },
    rain: { bg1: '#E3F0FA', bg2: '#C4DDF2', badge: '🌧️ 午後雷陣雨' },
  };

  const p = palettes[kind];
  const isDark = kind === 'nightmarket' || kind === 'eve';

  return (
    <div
      style={{
        width: '100%',
        height,
        borderRadius: '22px',
        overflow: 'hidden',
        boxShadow: 'inset 0 -4px 10px rgba(0,0,0,0.08), 0 6px 14px rgba(61,44,46,0.1)',
        position: 'relative',
      }}
    >
      <svg
        role="img"
        aria-label={p.badge}
        viewBox="0 0 480 160"
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={`scene-bg-${kind}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={p.bg1} />
            <stop offset="100%" stopColor={p.bg2} />
          </linearGradient>
          <filter id="clay-soft" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#3D2C2E" floodOpacity="0.18" />
          </filter>
        </defs>

        <rect width="480" height="160" fill={`url(#scene-bg-${kind})`} />

        {/* Soft clay clouds or stars */}
        {!isDark ? (
          <g fill="#FFFFFF" opacity="0.85">
            <ellipse cx="75" cy="36" rx="28" ry="13" />
            <ellipse cx="96" cy="33" rx="20" ry="12" />
            <ellipse cx="385" cy="40" rx="32" ry="14" />
            <ellipse cx="408" cy="36" rx="20" ry="11" />
          </g>
        ) : (
          <g fill="#FFD15C">
            <circle cx="55" cy="28" r="3" />
            <circle cx="145" cy="42" r="2.2" />
            <circle cx="340" cy="24" r="3.2" />
            <circle cx="425" cy="38" r="2.5" />
          </g>
        )}

        {/* Ground */}
        <path
          d="M0 124 Q240 112 480 124 L480 160 L0 160 Z"
          fill={isDark ? '#324A3E' : '#8BE099'}
        />

        {/* Scene-specific 3D clay props */}
        {kind === 'market' && (
          <g filter="url(#clay-soft)">
            <rect x="130" y="64" width="220" height="62" rx="14" fill="#FFF8EC" />
            <rect x="120" y="46" width="240" height="24" rx="10" fill="#FF6B57" />
            <rect x="160" y="46" width="40" height="24" fill="#FFFFFF" />
            <rect x="240" y="46" width="40" height="24" fill="#FFFFFF" />
            <rect x="320" y="46" width="32" height="24" rx="8" fill="#FFFFFF" />
            <circle cx="175" cy="108" r="14" fill="#52C47C" />
            <circle cx="215" cy="108" r="14" fill="#FF9F43" />
            <rect x="260" y="92" width="52" height="26" rx="8" fill="#4DA6FF" />
          </g>
        )}

        {kind === 'street' && (
          <g filter="url(#clay-soft)">
            <rect x="135" y="68" width="165" height="54" rx="16" fill="#FF7E47" />
            <rect x="275" y="78" width="60" height="44" rx="12" fill="#FFFFFF" />
            <rect x="285" y="84" width="38" height="20" rx="6" fill="#9BD3FF" />
            <circle cx="175" cy="126" r="15" fill="#3D2C2E" />
            <circle cx="295" cy="126" r="15" fill="#3D2C2E" />
            <polygon points="195,68 235,44 235,68" fill="#FFD15C" />
            <path d="M150 56 Q165 44 180 56" stroke="#FF7E47" strokeWidth="4" fill="none" strokeLinecap="round" />
          </g>
        )}

        {kind === 'temple' && (
          <g filter="url(#clay-soft)">
            <rect x="145" y="74" width="190" height="56" rx="10" fill="#D94F4F" />
            <path d="M115 78 Q240 44 365 78 L345 92 L135 92 Z" fill="#FFB830" />
            <path d="M165 56 Q240 34 315 56 L300 68 L180 68 Z" fill="#FF9F1C" />
            <circle cx="145" cy="102" r="11" fill="#FF5A5F" />
            <circle cx="335" cy="102" r="11" fill="#FF5A5F" />
          </g>
        )}

        {kind === 'school' && (
          <g filter="url(#clay-soft)">
            <rect x="125" y="62" width="230" height="66" rx="14" fill="#FFE07D" />
            <rect x="115" y="50" width="250" height="18" rx="9" fill="#FF7E47" />
            <circle cx="240" cy="84" r="14" fill="#FFFFFF" />
            <line x1="240" y1="84" x2="240" y2="75" stroke="#3D2C2E" strokeWidth="3" strokeLinecap="round" />
            <line x1="240" y1="84" x2="248" y2="86" stroke="#3D2C2E" strokeWidth="3" strokeLinecap="round" />
            <rect x="220" y="104" width="40" height="24" rx="6" fill="#4DA6FF" />
          </g>
        )}

        {kind === 'tv' && (
          <g filter="url(#clay-soft)">
            <rect x="140" y="44" width="200" height="84" rx="20" fill="#4DA6FF" />
            <rect x="156" y="56" width="144" height="60" rx="12" fill="#FFF9F0" />
            <circle cx="200" cy="86" r="14" fill="#FF7E47" />
            <circle cx="235" cy="86" r="14" fill="#52C47C" />
            <circle cx="270" cy="86" r="14" fill="#5B8FB9" />
            <circle cx="320" cy="70" r="7" fill="#FFD15C" />
            <circle cx="320" cy="92" r="7" fill="#FF5A5F" />
          </g>
        )}

        {kind === 'station' && (
          <g filter="url(#clay-soft)">
            <rect x="115" y="66" width="250" height="58" rx="16" fill="#FFFFFF" />
            <rect x="115" y="66" width="250" height="16" rx="8" fill="#4DA6FF" />
            <rect x="140" y="90" width="46" height="22" rx="6" fill="#9BD3FF" />
            <rect x="200" y="90" width="46" height="22" rx="6" fill="#9BD3FF" />
            <rect x="260" y="90" width="46" height="22" rx="6" fill="#9BD3FF" />
            <circle cx="332" cy="98" r="8" fill="#FFD15C" />
          </g>
        )}

        {(kind === 'nightmarket' || kind === 'eve') && (
          <g filter="url(#clay-soft)">
            <line x1="60" y1="36" x2="420" y2="36" stroke="#FFD15C" strokeWidth="3" />
            <circle cx="110" cy="52" r="14" fill="#FF5A5F" />
            <circle cx="175" cy="52" r="14" fill="#FFD15C" />
            <circle cx="240" cy="52" r="14" fill="#FF7E47" />
            <circle cx="305" cy="52" r="14" fill="#52C47C" />
            <circle cx="370" cy="52" r="14" fill="#FF77A9" />
            <rect x="145" y="84" width="190" height="44" rx="14" fill="#FFD15C" />
            <rect x="215" y="70" width="50" height="18" rx="8" fill="#FF7E47" />
          </g>
        )}

        {(kind === 'vote' || kind === 'draw') && (
          <g filter="url(#clay-soft)">
            <rect x="175" y="54" width="130" height="74" rx="16" fill="#FF7E47" />
            <rect x="195" y="42" width="90" height="18" rx="8" fill="#FFD15C" />
            <rect x="215" y="47" width="50" height="7" rx="3" fill="#3D2C2E" />
            <rect x="220" y="20" width="40" height="30" rx="6" fill="#FFFFFF" />
          </g>
        )}

        {(kind === 'bribe' || kind === 'fakenews' || kind === 'rain') && (
          <g filter="url(#clay-soft)">
            <circle cx="240" cy="78" r="38" fill="#FFFFFF" />
            <text x="240" y="90" textAnchor="middle" fontSize="36">
              {kind === 'bribe' ? '🚫' : kind === 'fakenews' ? '🔍' : '☔'}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};
