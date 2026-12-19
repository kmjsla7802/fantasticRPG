import { ActiveDialogue, BaseSkillId } from '../game/types';
import { ASSETS } from '../game/worldData';

export function SkillIconSvg({
  icon,
  className = 'w-6 h-6',
}: {
  icon: 'sword' | 'flame' | 'bow' | 'shield';
  className?: string;
}) {
  if (icon === 'sword') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14.5 17.5 3 6V3h3l11.5 11.5" />
        <path d="m13 19 6-6" />
        <path d="m16 16 4 4" />
        <path d="m19 21 2-2" />
      </svg>
    );
  }
  if (icon === 'flame') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" stroke="#2A241E" strokeWidth="1.6">
        <path d="M12 2c1.4 3.4 4.8 4.9 6.2 8.2C19.6 13.6 17.8 20 12 21c-5.8-1-7.6-7.4-6.2-10.8.8-1.9 2.3-3.2 3.1-4.8.4 1.6 1.5 2.4 2.4 2.4-.2-2 .2-4 .7-5.8Z" />
      </svg>
    );
  }
  if (icon === 'bow') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 20 20 4" />
        <path d="M14 4h6v6" />
        <path d="M6.5 6.5c6-1.5 12.5 5 11 11" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" stroke="#2A241E" strokeWidth="1.7">
      <path d="M12 3 4.5 6v5.6c0 4.6 3.1 8.3 7.5 9.4 4.4-1.1 7.5-4.8 7.5-9.4V6L12 3Z" />
    </svg>
  );
}

export function BaseSkillMiniIcon({ id, className = 'w-5 h-5' }: { id: BaseSkillId; className?: string }) {
  const iconMap: Record<BaseSkillId, 'sword' | 'flame' | 'bow' | 'shield'> = {
    slash: 'sword',
    ember: 'flame',
    arrow: 'bow',
    guard: 'shield',
  };
  return <SkillIconSvg icon={iconMap[id]} className={className} />;
}

export function PortraitBox({
  portrait,
  portraitColor = '#465B75',
  alt,
  className = 'w-16 h-16',
}: {
  portrait: ActiveDialogue['portrait'];
  portraitColor?: string;
  alt: string;
  className?: string;
}) {
  if (portrait === 'hero' || portrait === 'boss') {
    const src = portrait === 'hero' ? ASSETS.heroPortrait : ASSETS.bossPortrait;
    return (
      <div
        className={`${className} shrink-0 overflow-hidden rounded-lg border-2 border-[#2A241E] bg-[#F4ECD8]`}
      >
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const bg = portrait === 'chief' ? '#EFE2C6' : portrait === 'altar' ? '#EFE5CC' : '#E7E1D3';

  return (
    <div
      className={`${className} shrink-0 overflow-hidden rounded-lg border-2 border-[#2A241E]`}
      style={{ backgroundColor: bg }}
      aria-label={alt}
    >
      <svg viewBox="0 0 80 80" className="h-full w-full">
        {portrait === 'chief' && (
          <>
            <rect x="18" y="54" width="44" height="30" rx="12" fill="#7A5438" stroke="#2A241E" strokeWidth="3" />
            <circle cx="40" cy="39" r="19" fill="#F6D8BC" stroke="#2A241E" strokeWidth="3" />
            <path d="M23 43c2 14 32 14 34 0" fill="#EFE9DD" stroke="#2A241E" strokeWidth="2.5" />
            <rect x="16" y="16" width="48" height="12" rx="6" fill="#9C4B38" stroke="#2A241E" strokeWidth="3" />
            <rect x="31" y="34" width="5" height="5" rx="1" fill="#2A241E" />
            <rect x="44" y="34" width="5" height="5" rx="1" fill="#2A241E" />
          </>
        )}
        {portrait === 'job_master' && (
          <>
            <rect x="16" y="52" width="48" height="32" rx="12" fill={portraitColor} stroke="#2A241E" strokeWidth="3" />
            <circle cx="40" cy="39" r="19" fill="#F6D8BC" stroke="#2A241E" strokeWidth="3" />
            <path d="M20 33c0-18 40-18 40 0Z" fill={portraitColor} stroke="#2A241E" strokeWidth="3" strokeLinejoin="round" />
            <rect x="31" y="35" width="5" height="5" rx="1" fill="#2A241E" />
            <rect x="44" y="35" width="5" height="5" rx="1" fill="#2A241E" />
            <circle cx="40" cy="64" r="5" fill="#F8E7B4" stroke="#2A241E" strokeWidth="2" />
          </>
        )}
        {portrait === 'altar' && (
          <>
            <path d="M40 12 58 38 40 64 22 38Z" fill="#E5A32E" stroke="#2A241E" strokeWidth="3" strokeLinejoin="round" />
            <path d="M40 20 50 38 40 54 30 38Z" fill="#FFE08A" />
          </>
        )}
      </svg>
    </div>
  );
}
