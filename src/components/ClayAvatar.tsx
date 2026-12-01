import React from 'react';

interface ClayAvatarProps {
  id: string;
  name: string;
  size?: number;
  avatarUrl?: string;
}

const IMAGE_AVAILABLE_IDS = new Set(['hero-orange', 'rival-bun']);

export const ClayAvatar: React.FC<ClayAvatarProps> = ({
  id,
  name,
  size = 88,
  avatarUrl,
}) => {
  if (avatarUrl && IMAGE_AVAILABLE_IDS.has(id)) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        width={size}
        height={size}
        style={{
          width: size,
          height: size,
          borderRadius: '24px',
          objectFit: 'cover',
          boxShadow: '0 8px 16px rgba(61, 44, 46, 0.16), inset 0 2px 6px rgba(255,255,255,0.6)',
          flexShrink: 0,
        }}
      />
    );
  }

  // Soft 3D clay-shaded SVG portraits for remaining characters
  const palette: Record<
    string,
    { bg: string; outfit: string; hair: string; accessory: string; cheek: string }
  > = {
    'hero-green': {
      bg: '#E8F9EE',
      outfit: '#52C47C',
      hair: '#4A352F',
      accessory: '#8DE2A8',
      cheek: '#FF9E9E',
    },
    'hero-blue': {
      bg: '#E8F4FF',
      outfit: '#4DA6FF',
      hair: '#3A2E39',
      accessory: '#FFD15C',
      cheek: '#FFA6B8',
    },
    'hero-pink': {
      bg: '#FFEBF3',
      outfit: '#FF77A9',
      hair: '#5A3A31',
      accessory: '#FFD15C',
      cheek: '#FF92B2',
    },
    'rival-rule': {
      bg: '#EEF3F9',
      outfit: '#5B8FB9',
      hair: '#2F2D3A',
      accessory: '#FFE082',
      cheek: '#F59E9E',
    },
  };

  const p = palette[id] ?? palette['hero-blue'];
  const gradId = `clay-grad-${id}`;

  return (
    <svg
      role="img"
      aria-label={name}
      viewBox="0 0 120 120"
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        borderRadius: '24px',
        boxShadow: '0 8px 16px rgba(61, 44, 46, 0.16), inset 0 2px 6px rgba(255,255,255,0.8)',
        flexShrink: 0,
      }}
    >
      <defs>
        <radialGradient id={`${gradId}-skin`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFE8D6" />
          <stop offset="70%" stopColor="#FAD2B8" />
          <stop offset="100%" stopColor="#E6B292" />
        </radialGradient>
        <linearGradient id={`${gradId}-outfit`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={p.outfit} />
          <stop offset="100%" stopColor="#2F2C33" stopOpacity="0.2" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="24" fill={p.bg} />

      {/* Shoulders / Outfit */}
      <path
        d="M22 120 C22 88, 98 88, 98 120 Z"
        fill={p.outfit}
      />
      <path
        d="M22 120 C22 88, 98 88, 98 120 Z"
        fill={`url(#${gradId}-outfit)`}
        opacity="0.3"
      />

      {/* Neck */}
      <rect x="51" y="76" width="18" height="18" rx="8" fill="#F2BE9E" />

      {/* Ears */}
      <circle cx="30" cy="57" r="8" fill="#F6C5A7" />
      <circle cx="90" cy="57" r="8" fill="#F6C5A7" />

      {/* Head */}
      <ellipse cx="60" cy="56" rx="30" ry="29" fill={`url(#${gradId}-skin)`} />

      {/* Hair */}
      <path
        d="M29 52 C28 24, 92 24, 91 52 C84 36, 36 36, 29 52 Z"
        fill={p.hair}
      />

      {/* Character-specific clay accessories */}
      {id === 'hero-green' && (
        <>
          <ellipse cx="60" cy="27" rx="22" ry="9" fill={p.outfit} />
          <path d="M60 18 Q68 8 74 14 Q68 20 60 18 Z" fill="#8DE2A8" />
          <circle cx="48" cy="55" r="9" fill="none" stroke="#3D2C2E" strokeWidth="2.8" />
          <circle cx="72" cy="55" r="9" fill="none" stroke="#3D2C2E" strokeWidth="2.8" />
          <line x1="57" y1="55" x2="63" y2="55" stroke="#3D2C2E" strokeWidth="2.8" />
        </>
      )}

      {id === 'hero-blue' && (
        <>
          <path d="M30 38 C32 16, 88 16, 90 38 Z" fill="#FFD15C" />
          <rect x="26" y="36" width="68" height="7" rx="3.5" fill="#F5B82E" />
          <circle cx="60" cy="28" r="5" fill="#FFF" />
        </>
      )}

      {id === 'hero-pink' && (
        <>
          <polygon points="36,34 44,18 52,32" fill="#FF77A9" />
          <polygon points="84,34 76,18 68,32" fill="#FF77A9" />
          <path d="M32 34 Q60 26 88 34" stroke="#FFD15C" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      )}

      {id === 'rival-rule' && (
        <>
          <rect x="38" y="48" width="18" height="13" rx="3" fill="none" stroke="#2F2D3A" strokeWidth="2.8" />
          <rect x="64" y="48" width="18" height="13" rx="3" fill="none" stroke="#2F2D3A" strokeWidth="2.8" />
          <line x1="56" y1="54" x2="64" y2="54" stroke="#2F2D3A" strokeWidth="2.8" />
        </>
      )}

      {/* Eyes */}
      <circle cx="48" cy="55" r="4.2" fill="#3D2C2E" />
      <circle cx="72" cy="55" r="4.2" fill="#3D2C2E" />
      <circle cx="49.5" cy="53.5" r="1.4" fill="#FFFFFF" />
      <circle cx="73.5" cy="53.5" r="1.4" fill="#FFFFFF" />

      {/* Rosy Clay Cheeks */}
      <ellipse cx="40" cy="64" rx="5.5" ry="3.5" fill={p.cheek} opacity="0.65" />
      <ellipse cx="80" cy="64" rx="5.5" ry="3.5" fill={p.cheek} opacity="0.65" />

      {/* Smile */}
      <path
        d="M52 67 Q60 74 68 67"
        fill="none"
        stroke="#3D2C2E"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
};
