import React from 'react';
import { cn } from '@/lib/cn';

interface BrandMarkProps {
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export function BrandLogoIcon({
  inverted = false,
  className,
}: {
  inverted?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="nsctTerraGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EA580C" />
          <stop offset="100%" stopColor={inverted ? '#9A3412' : '#1C1917'} />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="12"
        fill="url(#nsctTerraGrad)"
        stroke={inverted ? 'rgba(255,255,255,0.22)' : 'rgba(234,88,12,0.25)'}
        strokeWidth="1.2"
      />
      <path
        d="M11.5 28V12H15.6L22.6 22.5V12H26.5V28H22.4L15.4 17.5V28H11.5Z"
        fill="#FFFFFF"
      />
      <circle cx="29.5" cy="10.5" r="3" fill="#0D9488" />
    </svg>
  );
}

export function BrandMark({
  inverted = false,
  size = 'md',
  showTagline = false,
  className,
}: BrandMarkProps) {
  const iconSizes = {
    sm: 'h-7 w-7',
    md: 'h-9 w-9',
    lg: 'h-11 w-11',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-[1.15rem] sm:text-[1.22rem]',
    lg: 'text-2xl',
  };

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none group', className)}>
      <BrandLogoIcon
        inverted={inverted}
        className={cn(
          iconSizes[size],
          'transition-transform duration-200 group-hover:scale-[1.04]'
        )}
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-heading tracking-[-0.04em]',
            textSizes[size],
            inverted ? 'text-[#FAF6F0]' : 'text-[#1C1917]'
          )}
        >
          <span className="font-extrabold">nsct</span>
          <span
            className={cn(
              'font-semibold',
              inverted ? 'text-orange-300' : 'text-[#EA580C]'
            )}
          >
            preparation
          </span>
          <span
            className="inline-block ml-0.5 h-1.5 w-1.5 rounded-full bg-[#0D9488] align-baseline"
            aria-hidden="true"
          />
        </span>
        {showTagline && (
          <span
            className={cn(
              'mt-1 text-[10px] font-bold uppercase tracking-[0.14em]',
              inverted ? 'text-teal-300' : 'text-stone-500'
            )}
          >
            HEC NSCT Study Studio
          </span>
        )}
      </span>
    </span>
  );
}
