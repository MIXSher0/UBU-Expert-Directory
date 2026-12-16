import { useEffect, useState } from 'react';
import { getInitials, isValidHttpUrl } from '../utils/expertUtils';

interface ExpertAvatarProps {
  fullName: string;
  photoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

const PASTEL_TONES = [
  'bg-[#EEF3FF] text-[#21409A] border-[#D6E2FF]',
  'bg-[#FDF0F7] text-[#E6007E] border-[#F9C2E0]',
  'bg-[#FEF9DB] text-[#21409A] border-[#F7E48B]',
  'bg-[#F1F5F9] text-[#21409A] border-[#CBD5E1]',
];

function getPastelTone(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return PASTEL_TONES[hash % PASTEL_TONES.length];
}

export function ExpertAvatar({ fullName, photoUrl, size = 'md' }: ExpertAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  const showPhoto = isValidHttpUrl(photoUrl) && !imgFailed;
  const initials = getInitials(fullName);
  const toneClass = getPastelTone(fullName || 'UBU');

  const sizeClass =
    size === 'lg'
      ? 'h-[76px] w-[76px] sm:h-[88px] sm:w-[88px] text-[1.4rem] sm:text-[1.65rem]'
      : size === 'sm'
        ? 'h-[52px] w-[52px] text-[0.98rem]'
        : 'h-[58px] w-[58px] text-[1.05rem]';

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] font-semibold select-none ${toneClass} ${sizeClass}`}
      aria-hidden="true"
    >
      <span className="inline-flex items-center justify-center leading-none">{initials}</span>
      {showPhoto && (
        <img
          src={photoUrl!.trim()}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 z-[2] h-full w-full rounded-full bg-white object-cover object-[center_18%]"
        />
      )}
    </div>
  );
}
