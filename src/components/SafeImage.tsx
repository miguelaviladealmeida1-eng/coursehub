import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  accentHex?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
  accentHex = '#3B82F6',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50 dark:from-[#111827] dark:via-[#141D30] dark:to-[#18223A] text-slate-600 dark:text-slate-300 select-none"
        role="img"
        aria-label={alt}
      >
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center mb-2 border border-slate-200 dark:border-slate-700/70 bg-white/70 dark:bg-slate-900/60"
          style={{ color: accentHex }}
        >
          <BookOpen className="w-5 h-5" />
        </div>
        {fallbackLabel && (
          <span className="text-xs font-medium text-center line-clamp-2 max-w-[90%] text-slate-500 dark:text-slate-400">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
