import React from 'react';

interface BrandMarkProps {
  size?: number;
}

export default function BrandMark({ size = 28 }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="7" fill="var(--ef-accent)" />
      <path
        d="M9.5 9H22.5V12.3H13.1V15.3H21V18.4H13.1V22.2H22.5V25.5H9.5V9Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
