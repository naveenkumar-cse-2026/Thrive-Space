import React from 'react';

interface ThriveLogoProps {
  size?: number;
  className?: string;
}

/**
 * Circular lotus meditation medallion logo matching Page 1 & Page 2 of the reference PDF.
 */
export const ThriveLogo: React.FC<ThriveLogoProps> = ({ size = 120, className = '' }) => {
  const uid = React.useId().replace(/:/g, '');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 240 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="THRIVE SPACE lotus meditation logo"
    >
      <defs>
        {/* Outer ring lavender-to-mint gradient */}
        <linearGradient id={`ringGrad-${uid}`} x1="20" y1="20" x2="220" y2="220" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B89FE8" />
          <stop offset="50%" stopColor="#9FAEE8" />
          <stop offset="100%" stopColor="#8ED1BD" />
        </linearGradient>

        {/* Inner midnight indigo sky */}
        <radialGradient id={`skyGrad-${uid}`} cx="50%" cy="48%" r="54%">
          <stop offset="0%" stopColor="#353A63" />
          <stop offset="55%" stopColor="#222544" />
          <stop offset="100%" stopColor="#16182E" />
        </radialGradient>

        {/* Aura glow behind figure */}
        <radialGradient id={`auraGrad-${uid}`} cx="50%" cy="48%" r="40%">
          <stop offset="0%" stopColor="#EAE6FF" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#C4B6F2" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#8DD3C0" stopOpacity="0" />
        </radialGradient>

        {/* Lotus petal lavender-to-mint gradient */}
        <linearGradient id={`petalLav-${uid}`} x1="120" y1="90" x2="120" y2="175" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EFE9FF" />
          <stop offset="60%" stopColor="#C5B6EA" />
          <stop offset="100%" stopColor="#93D2BE" />
        </linearGradient>

        <linearGradient id={`petalMint-${uid}`} x1="75" y1="115" x2="165" y2="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D7F2E8" />
          <stop offset="100%" stopColor="#7DC4B0" />
        </linearGradient>

        <linearGradient id={`silhouetteGrad-${uid}`} x1="120" y1="88" x2="120" y2="162" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2B2E52" />
          <stop offset="100%" stopColor="#1D203B" />
        </linearGradient>

        {/* Curved text paths */}
        <path id={`topArc-${uid}`} d="M 38 120 A 82 82 0 0 1 202 120" />
        <path id={`bottomArc-${uid}`} d="M 32 120 A 88 88 0 0 0 208 120" />
      </defs>

      {/* Soft outer shadow ring */}
      <circle cx="120" cy="120" r="115" fill={`url(#ringGrad-${uid})`} stroke="rgba(255,255,255,0.65)" strokeWidth="2.5" />
      <circle cx="120" cy="120" r="95" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />

      {/* Inner midnight sky */}
      <circle cx="120" cy="120" r="92" fill={`url(#skyGrad-${uid})`} />

      {/* Subtle stars */}
      <circle cx="72" cy="72" r="1.2" fill="#FFFFFF" opacity="0.8" />
      <circle cx="166" cy="76" r="1.4" fill="#E8E4FF" opacity="0.85" />
      <circle cx="58" cy="106" r="1" fill="#FFFFFF" opacity="0.6" />
      <circle cx="182" cy="110" r="1.1" fill="#BCE8DA" opacity="0.7" />
      <circle cx="88" cy="56" r="0.9" fill="#FFFFFF" opacity="0.65" />
      <circle cx="152" cy="56" r="0.9" fill="#FFFFFF" opacity="0.65" />

      {/* Crescent moon & three dots at top */}
      <circle cx="112" cy="55" r="1.2" fill="#E6E1FF" opacity="0.75" />
      <circle cx="120" cy="53" r="1.5" fill="#FFFFFF" opacity="0.9" />
      <circle cx="128" cy="55" r="1.2" fill="#E6E1FF" opacity="0.75" />
      <path
        d="M123.5 62.5C120.4 62.5 117.8 65 117.8 68.1C117.8 71.2 120.4 73.7 123.5 73.7C124.8 73.7 126 73.2 127 72.4C125.6 74.5 123.1 75.8 120.3 75.6C116.5 75.3 113.5 72.1 113.5 68.2C113.5 64.1 116.8 60.8 120.9 60.8C122.7 60.8 124.4 61.5 125.7 62.6C125 62.5 124.2 62.5 123.5 62.5Z"
        fill="#F4F1FF"
      />

      {/* Glowing meditation aura */}
      <circle cx="120" cy="116" r="54" fill={`url(#auraGrad-${uid})`} />
      <circle cx="120" cy="116" r="36" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
      <circle cx="120" cy="116" r="46" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />

      {/* Botanical leaves left & right */}
      <g opacity="0.75" stroke="#99D6C3" strokeWidth="1.2" fill="none">
        <path d="M72 162 C62 148 56 132 54 116" />
        <path d="M54 122 C48 120 45 114 48 110 C52 112 55 117 54 122Z" fill="#99D6C3" fillOpacity="0.3" />
        <path d="M59 135 C51 134 48 128 51 124 C56 126 59 130 59 135Z" fill="#99D6C3" fillOpacity="0.3" />
        <path d="M65 148 C56 148 53 142 56 138 C61 140 64 143 65 148Z" fill="#99D6C3" fillOpacity="0.3" />

        <path d="M168 162 C178 148 184 132 186 116" />
        <path d="M186 122 C192 120 195 114 192 110 C188 112 185 117 186 122Z" fill="#99D6C3" fillOpacity="0.3" />
        <path d="M181 135 C189 134 192 128 189 124 C184 126 181 130 181 135Z" fill="#99D6C3" fillOpacity="0.3" />
        <path d="M175 148 C184 148 187 142 184 138 C179 140 176 143 175 148Z" fill="#99D6C3" fillOpacity="0.3" />
      </g>

      {/* Outer lotus petals */}
      <path d="M120 168 C90 162 66 145 62 122 C78 122 100 135 120 168Z" fill={`url(#petalMint-${uid})`} opacity="0.88" />
      <path d="M120 168 C150 162 174 145 178 122 C162 122 140 135 120 168Z" fill={`url(#petalMint-${uid})`} opacity="0.88" />

      {/* Mid lotus petals */}
      <path d="M120 168 C92 152 80 124 84 96 C98 106 112 130 120 168Z" fill={`url(#petalLav-${uid})`} opacity="0.92" />
      <path d="M120 168 C148 152 160 124 156 96 C142 106 128 130 120 168Z" fill={`url(#petalLav-${uid})`} opacity="0.92" />

      {/* Center lotus petals */}
      <path d="M120 170 C102 148 98 116 120 88 C142 116 138 148 120 170Z" fill={`url(#petalLav-${uid})`} />
      <path d="M120 172 C100 170 86 160 76 148 C92 146 108 154 120 172Z" fill="#A6E0CE" opacity="0.85" />
      <path d="M120 172 C140 170 154 160 164 148 C148 146 132 154 120 172Z" fill="#A6E0CE" opacity="0.85" />

      {/* Meditating silhouette */}
      <g fill={`url(#silhouetteGrad-${uid})`}>
        {/* Hair bun + head */}
        <circle cx="120" cy="88" r="4.2" />
        <circle cx="120" cy="98" r="8.2" />
        {/* Torso & crossed legs */}
        <path d="M114 107 C110 112 106 122 103 130 L94 138 C91 140 92 143 96 143 L106 142 L101 149 C96 154 99 158 106 158 L134 158 C141 158 144 154 139 149 L134 142 L144 143 C148 143 149 140 146 138 L137 130 C134 122 130 112 126 107 C124 106 116 106 114 107Z" />
        {/* Inner glowing heart center */}
        <circle cx="120" cy="124" r="5" fill="#E9E4FF" opacity="0.35" />
      </g>

      {/* Left & Right diamond accents on outer ring */}
      <path d="M23 120 L26 117 L29 120 L26 123 Z" fill="#FFFFFF" opacity="0.85" />
      <path d="M211 120 L214 117 L217 120 L214 123 Z" fill="#FFFFFF" opacity="0.85" />

      {/* THRIVE / SPACE curved typography */}
      <text
        fill="#FFFFFF"
        fontSize="16.5"
        fontWeight="600"
        letterSpacing="6"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        <textPath href={`#topArc-${uid}`} startOffset="50%" textAnchor="middle">
          THRIVE
        </textPath>
      </text>
      <text
        fill="#FFFFFF"
        fontSize="16.5"
        fontWeight="600"
        letterSpacing="7"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        <textPath href={`#bottomArc-${uid}`} startOffset="50%" textAnchor="middle">
          SPACE
        </textPath>
      </text>
    </svg>
  );
};
