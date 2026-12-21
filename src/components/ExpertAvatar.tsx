import { useEffect, useState } from 'react';
import { getInitials, isValidHttpUrl } from '../utils/expertUtils';

interface ExpertAvatarProps {
  fullName: string;
  photoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

const PASTEL_TONES = [
  'bg-gradient-to-b from-[#F8FAFF] to-[#DCE7FF] text-[#1E3B91] border-[#B2C7F5]',
  'bg-gradient-to-b from-[#FFF6FB] to-[#FAD8EB] text-[#D20073] border-[#ECA9CF]',
  'bg-gradient-to-b from-[#FFFCE8] to-[#F9E798] text-[#1E3B91] border-[#DFC467]',
  'bg-gradient-to-b from-[#FAF7EF] to-[#E6DEC9] text-[#2B374E] border-[#C8BDA6]',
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
      className={`sk-avatar-ring relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border font-semibold select-none ${toneClass} ${sizeClass}`}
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
          className="absolute inset-0 z-[2] h-full w-full rounded-full bg-[#FCF8EE] object-cover object-[center_18%]"
        />
      )}
    </div>
  );
}
