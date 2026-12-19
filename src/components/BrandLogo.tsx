import React, { useState } from 'react';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'h-9 w-9 rounded-lg',
  alt = 'Sri Anjanadri Enterprises logo',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-orange-500 text-white font-display font-extrabold text-xs shrink-0 ${className}`}
        aria-label={alt}
      >
        SA
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#F8F8F5] border border-slate-200 shrink-0 ${className}`}>
      <img
        src="/assets/aistudio/ss_30a94ec0.jpeg"
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover scale-[1.06]"
      />
    </div>
  );
};
