import React, { useMemo } from 'react';
import { renderClayPortrait } from './three/clayPortraitRenderer';

interface ClayAvatarProps {
  id: string;
  name: string;
  size?: number;
  avatarUrl?: string;
}

const IMAGE_AVAILABLE_IDS = new Set([
  'hero-orange',
  'hero-green',
  'rival-bun',
  'rival-rule',
]);

export const ClayAvatar: React.FC<ClayAvatarProps> = ({
  id,
  name,
  size = 88,
  avatarUrl,
}) => {
  const generated3DUrl = useMemo(() => {
    if (IMAGE_AVAILABLE_IDS.has(id)) return null;
    return renderClayPortrait(id);
  }, [id]);

  const src = IMAGE_AVAILABLE_IDS.has(id) ? avatarUrl : generated3DUrl;

  if (src) {
    return (
      <img
        src={src}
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

  // Fallback only if WebGL is unavailable
  return (
    <div
      role="img"
      aria-label={name}
      style={{
        width: size,
        height: size,
        borderRadius: '24px',
        background: '#ffefd6',
        display: 'grid',
        placeItems: 'center',
        fontWeight: 900,
        fontSize: Math.round(size * 0.36),
        boxShadow: '0 8px 16px rgba(61, 44, 46, 0.16)',
        flexShrink: 0,
      }}
    >
      {name.slice(0, 1)}
    </div>
  );
};
