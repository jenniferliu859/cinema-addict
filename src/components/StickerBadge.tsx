import { useState } from 'react';
import { Film } from 'lucide-react';
import { STICKERS } from '../data/studios';
import { StickerId } from '../types/movie';

interface StickerBadgeProps {
  stickerId: StickerId;
  rotation?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
  onClick?: () => void;
  title?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'w-11 h-11',
  sm: 'w-15 h-15',
  md: 'w-21 h-21',
  lg: 'w-26 h-26',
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
        interactive ? 'hover:scale-110 hover:-rotate-3 cursor-pointer active:scale-95' : ''
      }`}
      style={{ transform: `rotate(${rotation}deg)` }}
    >
      {!imgError ? (
        <div className="w-full h-full rounded-[20px] bg-white/95 p-1 ring-2 ring-white shadow-[0_6px_14px_rgba(219,39,119,0.16),0_2px_4px_rgba(92,42,62,0.08)] flex items-center justify-center">
          <img
            src={meta.src}
            alt={meta.label}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-contain mix-blend-multiply rounded-2xl"
          />
        </div>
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
        className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DB2777] rounded-2xl"
      >
        {content}
      </button>
    );
  }

  return content;
}
