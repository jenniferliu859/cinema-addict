import { useState } from 'react';
import { Film } from 'lucide-react';
import { STICKERS } from '../data/studios';
import { StickerId } from '../types/movie';

interface StickerBadgeProps {
  stickerId: StickerId;
  rotation?: number;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  onClick?: () => void;
  title?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-14 h-14',
  md: 'w-20 h-20',
  lg: 'w-24 h-24',
};

export function StickerBadge({
  stickerId,
  rotation = 0,
  size = 'md',
  interactive = false,
  onClick,
  title,
}: StickerBadgeProps) {
  const [imgError, setImgError] = useState(false);
  const meta = STICKERS[stickerId] ?? STICKERS.popcorn_bow;

  const content = (
    <div
      className={`relative ${SIZE_CLASSES[size]} select-none transition-transform duration-200 ease-out ${
        interactive ? 'hover:scale-110 cursor-pointer active:scale-95' : ''
      }`}
      style={{ transform: `rotate(${rotation}deg)` }}
    >
      {!imgError ? (
        <img
          src={meta.src}
          alt={meta.label}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-contain mix-blend-multiply drop-shadow-[0_4px_6px_rgba(92,42,62,0.14)]"
        />
      ) : (
        <div
          className="w-full h-full rounded-2xl border-2 border-white shadow-sm flex flex-col items-center justify-center p-1"
          style={{ backgroundColor: meta.accentBg }}
        >
          <Film className="w-5 h-5 text-[#BE185D]" aria-hidden="true" />
          <span className="text-[10px] font-medium text-[#6B4E5A] text-center leading-tight mt-0.5">
            {meta.label}
          </span>
        </div>
      )}
    </div>
  );

  if (interactive && onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title ?? `Sticker: ${meta.label} (click to swap)`}
        aria-label={`Swap sticker, currently ${meta.label}`}
        className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BE185D] rounded-xl"
      >
        {content}
      </button>
    );
  }

  return content;
}
