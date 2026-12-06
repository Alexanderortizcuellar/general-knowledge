import React from 'react';

interface CountryFlagProps {
  cca2: string;
  countryName: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CountryFlagProps['size']>, string> = {
  xs: 'w-6 h-[18px] rounded-[3px]',
  sm: 'w-10 h-[30px] rounded',
  md: 'w-16 h-12 rounded-md',
  lg: 'w-32 h-24 rounded-lg',
  xl: 'w-56 h-42 sm:w-64 sm:h-48 rounded-xl',
};

/**
 * Renders a crisp, locally-bundled SVG flag using `flag-icons` (4:3 ratio).
 */
export const CountryFlag: React.FC<CountryFlagProps> = ({
  cca2,
  countryName,
  size = 'md',
  className = '',
}) => {
  const code = cca2.toLowerCase();

  return (
    <div
      className={`relative overflow-hidden bg-slate-100 dark:bg-slate-900/90 border border-slate-300/80 dark:border-slate-700/70 shadow-sm flex items-center justify-center select-none shrink-0 ${SIZE_CLASSES[size]} ${className}`}
      title={`Flag of ${countryName}`}
      aria-label={`Flag of ${countryName}`}
    >
      <span
        className={`fi fi-${code} flag-card-svg`}
        style={{ width: '100%', height: '100%', backgroundSize: 'cover' }}
      />
    </div>
  );
};
