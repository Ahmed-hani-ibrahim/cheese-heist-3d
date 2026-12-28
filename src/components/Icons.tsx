import React from 'react';

interface IconProps {
  className?: string;
}

export function CheeseIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M3 16.5L13.2 4.5C17.4 5.5 20.6 8.3 21 12.2L21 17.5C21 18.3 20.3 19 19.5 19H4.5C3.4 19 2.6 17.6 3 16.5Z"
        fill="#f6c445"
        stroke="#2c1d0c"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 16L13.2 5.1C16.2 5.9 18.7 7.8 19.9 10.6L3.5 16Z"
        fill="#ffe073"
        opacity="0.7"
      />
      <circle cx="9.2" cy="14.2" r="1.6" fill="#c98016" />
      <circle cx="15.2" cy="12.6" r="1.9" fill="#c98016" />
      <circle cx="14.4" cy="16.4" r="1.1" fill="#c98016" />
      <circle cx="18.2" cy="15.2" r="0.9" fill="#c98016" />
    </svg>
  );
}

export function HeartIcon({ filled, className = 'w-5 h-5' }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 20.2C12 20.2 3.5 14.9 3.5 8.8C3.5 5.9 5.8 3.8 8.4 3.8C10.1 3.8 11.4 4.7 12 5.8C12.6 4.7 13.9 3.8 15.6 3.8C18.2 3.8 20.5 5.9 20.5 8.8C20.5 14.9 12 20.2 12 20.2Z"
        fill={filled ? '#e85548' : 'rgba(24, 18, 22, 0.55)'}
        stroke={filled ? '#2c1512' : 'rgba(244, 234, 213, 0.35)'}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M7.5 7.2C8.3 6.2 9.6 6.2 10.2 6.8"
          stroke="#ffaba3"
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </svg>
  );
}

export function StarIcon({ filled, className = 'w-6 h-6' }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.8L14.85 8.6L21.2 9.5L16.6 14L17.7 20.3L12 17.3L6.3 20.3L7.4 14L2.8 9.5L9.15 8.6L12 2.8Z"
        fill={filled ? '#f6c445' : 'rgba(28, 23, 28, 0.55)'}
        stroke={filled ? '#3b240b' : 'rgba(244, 234, 213, 0.32)'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MouseHoleIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M4 20V12C4 7.58 7.58 4 12 4C16.42 4 20 7.58 20 12V20H15.5V12C15.5 10.07 13.93 8.5 12 8.5C10.07 8.5 8.5 10.07 8.5 12V20H4Z"
        fill="#b8844c"
        stroke="#2b1b0c"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 20V12C8.5 10.07 10.07 8.5 12 8.5C13.93 8.5 15.5 10.07 15.5 12V20H8.5Z"
        fill="#ffd966"
      />
    </svg>
  );
}

export function TitleLockup() {
  return (
    <svg
      viewBox="0 0 420 118"
      className="w-full max-w-[380px] h-auto select-none"
      role="img"
      aria-label="Cheese Heist"
    >
      {/* Decorative Swiss cheese emblem behind wordmark */}
      <g transform="translate(8, 12)">
        <path
          d="M12 78L52 10C72 14 86 29 90 50V78C90 83 86 87 81 87H19C12 87 8 82 12 78Z"
          fill="#f6c445"
          stroke="#26180a"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path
          d="M18 75L52 18C66 22 77 32 82 46L18 75Z"
          fill="#ffe27a"
          opacity="0.72"
        />
        <circle cx="46" cy="64" r="7.5" fill="#c97e14" />
        <circle cx="68" cy="54" r="8.5" fill="#c97e14" />
        <circle cx="64" cy="74" r="5" fill="#c97e14" />
        {/* Tiny playful mouse ear silhouette peeking above */}
        <circle cx="44" cy="22" r="9" fill="#b7b0a8" stroke="#26180a" strokeWidth="3" />
        <circle cx="44" cy="22" r="4.8" fill="#e695a3" />
      </g>

      <text
        x="114"
        y="58"
        fontFamily="Georgia, Palatino Linotype, serif"
        fontWeight="700"
        fontSize="48"
        fill="#f8ecd1"
        stroke="#1c140e"
        strokeWidth="6"
        paintOrder="stroke fill"
        letterSpacing="1"
      >
        Cheese
      </text>
      <text
        x="118"
        y="102"
        fontFamily="Georgia, Palatino Linotype, serif"
        fontWeight="700"
        fontSize="46"
        fill="#f6c445"
        stroke="#1c140e"
        strokeWidth="6"
        paintOrder="stroke fill"
        letterSpacing="2"
      >
        Heist
      </text>
    </svg>
  );
}
