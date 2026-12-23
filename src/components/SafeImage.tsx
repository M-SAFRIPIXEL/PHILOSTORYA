import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

interface SafeImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> {
  src?: string | null;
  alt: string;
  fallbackClassName?: string;
}

/**
 * Image with a graceful placeholder when the URL is missing or fails to load.
 * Prevents broken-image alt text from spilling over product cards and banners.
 */
export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackClassName = '',
  ...rest
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <span
        role="img"
        aria-label={alt}
        className={`inline-flex items-center justify-center bg-gradient-to-br from-[#171717] via-[#101010] to-[#080808] text-white/20 ${className} ${fallbackClassName}`}
      >
        <ImageOff className="w-5 h-5 opacity-60" aria-hidden="true" />
      </span>
    );
  }

  return <img src={src} alt={alt} onError={() => setFailed(true)} className={className} {...rest} />;
};
