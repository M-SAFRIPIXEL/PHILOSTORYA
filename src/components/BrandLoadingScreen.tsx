import React from 'react';
import { DerbLogo } from './DerbLogo';

interface BrandLoadingScreenProps {
  message?: string;
}

export const BrandLoadingScreen: React.FC<BrandLoadingScreenProps> = ({
  message = 'Loading Luxury Streetwear Atelier...',
}) => {
  return (
    <div
      role="status"
      aria-label={message}
      className="min-h-screen bg-[#0A0A0A] flex items-center justify-center relative overflow-hidden select-none p-4"
    >
      {/* Soft ambient glow only — no frame, stroke, or rectangle */}
      <div
        aria-hidden="true"
        className="absolute w-56 h-56 sm:w-72 sm:h-72 bg-[#CCFF00]/15 rounded-full blur-[80px] pointer-events-none animate-pulse"
      />

      <DerbLogo
        className="relative z-10 w-28 sm:w-36 h-auto object-contain drop-shadow-[0_0_28px_rgba(204,255,0,0.65)]"
        alt="PHILOSTORYA Brand Logo"
      />
    </div>
  );
};

export default BrandLoadingScreen;
