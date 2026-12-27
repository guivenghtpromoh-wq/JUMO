import React from 'react';

interface JumoLogoProps {
  variant?: 'horizontal' | 'compact';
  tone?: 'dark-bg' | 'light-bg';
  height?: number;
  className?: string;
}

/**
 * Original typographic SVG logo for JUMO, honoring the attached official mark:
 * chartreuse-lime 'j' paired with interlocked geometric 'umo'.
 */
export const JumoLogo: React.FC<JumoLogoProps> = ({
  variant = 'horizontal',
  tone = 'dark-bg',
  height = 28,
  className = '',
}) => {
  const accent = tone === 'dark-bg' ? '#C8FF3D' : '#80BA1F';
  const main = tone === 'dark-bg' ? '#F5F5F5' : '#2C2F31';

  if (variant === 'compact') {
    return (
      <svg
        width={height}
        height={height}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${className}`}
        role="img"
        aria-label="JUMO"
      >
        <path
          d="M23.5 6v17.5c0 6-3.8 9.5-9.2 9.5-1.9 0-3.6-.4-5.2-1.3l2-5.1c1 .6 2 .9 3.1.9 2.5 0 3.8-1.5 3.8-4.3V6h5.5Z"
          fill={accent}
        />
        <circle cx="30" cy="27.5" r="4.2" fill={main} />
      </svg>
    );
  }

  return (
    <svg
      height={height}
      viewBox="0 0 184 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label="JUMO"
    >
      {/* Lime geometric 'j' stem */}
      <path
        d="M24 8v26c0 9-5.8 14-14.2 14-2.5 0-4.9-.6-7-1.7l2.5-6.6c1.3.7 2.6 1 4 1 3.7 0 5.7-2.2 5.7-6.6V8h9Z"
        fill={accent}
      />
      {/* 'u' */}
      <path
        d="M29.5 8v17.2c0 8.5 5.4 13.8 14.2 13.8 8.8 0 14.2-5.3 14.2-13.8V8h-8.9v16.7c0 4.1-2.1 6.5-5.3 6.5s-5.3-2.4-5.3-6.5V8h-8.9Z"
        fill={main}
      />
      {/* Interlocked 'm' */}
      <path
        d="M62.5 38V21.5c0-8.4 5.5-13.8 14.1-13.8 4.4 0 8.1 1.4 10.6 4.1 2.5-2.7 6.2-4.1 10.6-4.1 8.6 0 14.1 5.4 14.1 13.8V38h-8.9V21.8c0-3.9-2.2-6.3-5.6-6.3s-5.7 2.4-5.7 6.3V38h-8.9V21.8c0-3.9-2.2-6.3-5.7-6.3-3.4 0-5.6 2.4-5.6 6.3V38h-8.9Z"
        fill={main}
      />
      {/* Interlocked infinity-style 'o' */}
      <path
        d="M148 7.7c-9.1 0-16 6.7-16 15.6s6.9 15.7 16 15.7 16-6.8 16-15.7-6.9-15.6-16-15.6Zm0 23.2c-4.3 0-7.2-3.2-7.2-7.6s2.9-7.5 7.2-7.5 7.2 3.1 7.2 7.5-2.9 7.6-7.2 7.6Z"
        fill={main}
      />
      {/* Subtle connector stroke echoing attached logo */}
      <path
        d="M111.5 22.8c4.6 8 11.4 14.8 22.5 14.8"
        stroke={main}
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path
        d="M115.5 22.8c4.2 6.8 10 12.2 18.5 13.5"
        stroke={tone === 'dark-bg' ? '#101214' : '#F5F2EA'}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
};
