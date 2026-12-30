import React from 'react';

interface LogoProps {
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

/** Original QLESS logo mark: "Q" ring with forward arrow + QLESS wordmark (matching Stitch spec). */
export const Logo: React.FC<LogoProps> = ({
  inverted = false,
  size = 'md',
  showTagline = false,
}) => {
  const dim = size === 'lg' ? 44 : size === 'sm' ? 28 : 34;
  const textClass =
    size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg';
  const boxClass =
    size === 'lg'
      ? 'w-14 h-14 rounded-2xl'
      : size === 'sm'
        ? 'w-9 h-9 rounded-xl'
        : 'w-10 h-10 rounded-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${boxClass} flex items-center justify-center shrink-0 ${
          inverted ? 'bg-white text-primary' : 'bg-primary text-white'
        } shadow-sm`}
      >
        <svg
          width={dim * 0.72}
          height={dim * 0.72}
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="6"
            y="8"
            width="32"
            height="32"
            rx="16"
            stroke="currentColor"
            strokeWidth="4.5"
          />
          <path
            d="M25 25L39 39M39 39H30M39 39V30"
            stroke="currentColor"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="22" cy="24" r="4" fill="currentColor" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`${textClass} font-bold tracking-tight ${
            inverted ? 'text-white' : 'text-navy'
          }`}
        >
          QLESS
        </span>
        {showTagline && (
          <span
            className={`text-[11px] font-medium mt-1 ${
              inverted ? 'text-blue-100' : 'text-muted'
            }`}
          >
            Smart Bank Queue
          </span>
        )}
      </div>
    </div>
  );
};
