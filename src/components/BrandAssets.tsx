import React, {useState} from 'react';

const OFFICIAL_LOGO_URL = '/pwa-192x192.png';

export function ParkirLogo({
  size = 'md',
  inverted = false,
}: {
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
}) {
  const [imgError, setImgError] = useState(false);
  const dims =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-24 h-24' : 'w-12 h-12';

  if (!imgError && !inverted) {
    return (
      <div
        className={`${dims} relative rounded-2xl overflow-hidden shrink-0 select-none bg-[#0A6440] shadow-sm border border-emerald-900/10`}
      >
        <img
          src={OFFICIAL_LOGO_URL}
          alt="Logo Parkir Arjawinangun"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${dims} relative rounded-2xl flex flex-col items-center justify-center shrink-0 select-none ${
        inverted
          ? 'bg-white text-[#0A6440]'
          : 'bg-[#0A6440] text-white shadow-sm'
      }`}
    >
      <svg
        viewBox="0 0 80 80"
        className="w-[84%] h-[84%]"
        fill="none"
        aria-hidden="true"
      >
        {/* Monument / Gapura silhouette on right */}
        <path
          d="M54 46V26L58 18L62 26V46H54Z"
          fill={inverted ? '#7EB997' : '#5CB689'}
        />
        <rect
          x="52"
          y="42"
          width="12"
          height="5"
          rx="1"
          fill={inverted ? '#7EB997' : '#5CB689'}
        />
        {/* Bold P */}
        <path
          d="M17 16H36C44.5 16 50 21.2 50 29.2C50 37.2 44.5 42.5 36 42.5H27V51H17V16ZM27 24.5V34H35.2C38.6 34 40.6 32.1 40.6 29.2C40.6 26.3 38.6 24.5 35.2 24.5H27Z"
          fill="currentColor"
        />
        {/* Car silhouette tucked below */}
        <path
          d="M27 56L30.5 49.5C31.2 48.2 32.5 47.5 34 47.5H51C52.5 47.5 53.8 48.2 54.5 49.5L58 56H60.5C61.8 56 63 57.1 63 58.5V62.5C63 63.3 62.3 64 61.5 64H59.5V66.5C59.5 67.3 58.8 68 58 68H54.5C53.7 68 53 67.3 53 66.5V64H32V66.5C32 67.3 31.3 68 30.5 68H27C26.2 68 25.5 67.3 25.5 66.5V64H23.5C22.7 64 22 63.3 22 62.5V58.5C22 57.1 23.2 56 24.5 56H27ZM32.5 54.5H52.5L50.3 50.5H34.7L32.5 54.5Z"
          fill="currentColor"
        />
        <circle cx="30" cy="60" r="2.2" fill="#0A6440" />
        <circle cx="55" cy="60" r="2.2" fill="#0A6440" />
      </svg>
    </div>
  );
}

export function ArjawinangunWelcomeScene() {
  return (
    <svg
      viewBox="0 0 360 170"
      className="w-full h-auto block"
      fill="none"
      aria-label="Ilustrasi Gerbang Arjawinangun dengan kendaraan parkir"
    >
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F1F8F4" />
          <stop offset="100%" stopColor="#E1EFE7" />
        </linearGradient>
      </defs>
      <rect width="360" height="170" rx="16" fill="url(#skyGrad)" />
      {/* Foliage backdrop */}
      <path
        d="M0 132C28 110 62 114 88 128C118 112 146 118 175 128C210 112 248 115 278 126C308 114 338 116 360 128V170H0V132Z"
        fill="#A9D4BA"
      />
      <path
        d="M0 142C45 130 92 135 140 142C200 132 275 136 360 142V170H0V142Z"
        fill="#7EB997"
      />

      {/* Arjawinangun Monument / Gapura */}
      <g transform="translate(132, 34)">
        <rect x="34" y="42" width="28" height="62" fill="#CBD9D1" />
        <rect x="26" y="88" width="44" height="16" rx="2" fill="#B6C8BD" />
        <path d="M40 42L48 16L56 42H40Z" fill="#9FB7AA" />
        <rect x="31" y="40" width="34" height="5" rx="1" fill="#9FB7AA" />
        <rect x="44" y="54" width="8" height="22" rx="4" fill="#89A395" />
      </g>

      {/* Road */}
      <rect x="0" y="138" width="360" height="32" fill="#475569" />
      <rect x="0" y="138" width="360" height="3" fill="#CBD5E1" />
      <line
        x1="14"
        y1="154"
        x2="346"
        y2="154"
        stroke="#E2E8F0"
        strokeWidth="2.5"
        strokeDasharray="16 14"
      />

      {/* White Car on Left */}
      <g transform="translate(26, 108)">
        <path
          d="M12 22L24 8C27 4.5 31 3 36 3H74C80 3 85 5.5 89 10L99 22H108C113 22 117 25.5 117 30.5V37C117 39.2 115.2 41 113 41H104C104 41 102 41 100 41H22L10 41C6.5 41 4 38.5 4 35V28.5C4 24.8 7.5 22 12 22Z"
          fill="#FFFFFF"
          stroke="#1E293B"
          strokeWidth="1.5"
        />
        <path d="M27 19L35 9H56V19H27Z" fill="#CFE8D9" />
        <path d="M61 19V9H75L84 19H61Z" fill="#CFE8D9" />
        <circle cx="28" cy="41" r="9.5" fill="#1E293B" />
        <circle cx="28" cy="41" r="4.5" fill="#CBD5E1" />
        <circle cx="91" cy="41" r="9.5" fill="#1E293B" />
        <circle cx="91" cy="41" r="4.5" fill="#CBD5E1" />
      </g>

      {/* Yellow City Car Mid-Back */}
      <g transform="translate(148, 114) scale(0.72)">
        <path
          d="M10 18L20 6C23 3 27 2 32 2H64C69 2 73 4 77 8L85 18H93C96 18 99 21 99 25V31H6V24C6 20.5 7.8 18 10 18Z"
          fill="#F5C451"
          stroke="#785610"
          strokeWidth="1.5"
        />
        <circle cx="24" cy="31" r="7" fill="#1E293B" />
        <circle cx="78" cy="31" r="7" fill="#1E293B" />
      </g>

      {/* Motorcyclist on Right */}
      <g transform="translate(238, 92)">
        <circle cx="16" cy="54" r="11" fill="#1E293B" />
        <circle cx="16" cy="54" r="5" fill="#94A3B8" />
        <circle cx="62" cy="54" r="11" fill="#1E293B" />
        <circle cx="62" cy="54" r="5" fill="#94A3B8" />
        <path
          d="M18 46L34 34H54L64 48H22L18 46Z"
          fill="#1D5C96"
        />
        {/* Rider */}
        <circle cx="42" cy="14" r="8" fill="#0D6B3F" />
        <path
          d="M36 23H48L52 40H34L36 23Z"
          fill="#0F766E"
        />
        <path d="M46 28L58 34" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}
