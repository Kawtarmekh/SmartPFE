import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'light' | 'dark';
  showTagline?: boolean;
}

export const SmartPfeLogo: React.FC<LogoProps> = ({
  size = 'md',
  variant = 'dark',
  showTagline = true,
}) => {
  const iconSizes = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
  };

  const textSizes = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  const isLight = variant === 'light';

  return (
    <div className="flex items-center space-x-3 select-none">
      {/* Logo Institutionnel SmartPFE */}
      <div className={`relative ${iconSizes[size]} shrink-0 transition-transform duration-300 hover:scale-105`}>
        <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-md">
          <rect width="48" height="48" rx="14" fill="#0A192F" />
          <rect x="1" y="1" width="46" height="46" rx="13" stroke="#1E3A5F" strokeWidth="1.5" />

          <path d="M24 7L39 15.5V32.5L24 41L9 32.5V15.5L24 7Z" stroke="#2563EB" strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 7V41" stroke="#38BDF8" strokeWidth="1.5" strokeOpacity="0.7" />
          <path d="M9 15.5L39 32.5" stroke="#1E40AF" strokeWidth="1.2" strokeOpacity="0.5" />
          <path d="M39 15.5L9 32.5" stroke="#1E40AF" strokeWidth="1.2" strokeOpacity="0.5" />

          <polygon points="24,14 34,20 24,26 14,20" fill="#38BDF8" fillOpacity="0.35" />
          <polygon points="24,26 34,20 34,31 24,37" fill="#1E40AF" fillOpacity="0.6" />
          <polygon points="24,26 14,20 14,31 24,37" fill="#0284C7" fillOpacity="0.5" />

          <circle cx="24" cy="24" r="3.5" fill="#FF6F61" />
          <circle cx="24" cy="24" r="5" stroke="#FFA798" strokeWidth="1" strokeOpacity="0.6" />
        </svg>
      </div>

      {/* Titre & Sous-titre épuré */}
      <div className="flex flex-col">
        <div className="flex items-center leading-none">
          <span className={`font-extrabold tracking-tight ${textSizes[size]} ${isLight ? 'text-white' : 'text-navy-900'}`}>
            Smart<span className="text-royal-600">PFE</span>
          </span>
        </div>
        {showTagline && (
          <span className={`text-[11px] font-semibold tracking-wide mt-0.5 ${isLight ? 'text-azure-300' : 'text-slate-500'}`}>
            Plateforme d'Excellence
          </span>
        )}
      </div>
    </div>
  );
};
