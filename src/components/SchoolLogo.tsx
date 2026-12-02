import React, { useState } from 'react';

interface SchoolLogoProps {
  className?: string;
}

export const SchoolLogo: React.FC<SchoolLogoProps> = ({ className = 'w-10 h-10' }) => {
  const [failed, setFailed] = useState(false);

  if (!failed) {
    return (
      <img
        src="/api/school-logo"
        alt="ตราประจำโรงเรียนนครสวรรค์"
        onError={() => setFailed(true)}
        className={`${className} object-contain shrink-0 rounded-md bg-white`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} shrink-0`}
      role="img"
      aria-label="ตราประจำโรงเรียนนครสวรรค์"
    >
      <rect width="64" height="64" rx="12" fill="#742B90" />
      <circle cx="32" cy="32" r="23" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
      <path
        d="M32 14 L38 24 L46 24 L40 31 L43 42 L32 36 L21 42 L24 31 L18 24 L26 24 Z"
        fill="#FFFFFF"
      />
      <text
        x="32"
        y="53"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="8"
        fontWeight="700"
        fontFamily="sans-serif"
      >
        นว
      </text>
    </svg>
  );
};
