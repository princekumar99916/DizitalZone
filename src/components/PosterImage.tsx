import { useState } from 'react';
import { Film } from 'lucide-react';

interface PosterImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
}

export function PosterImage({ src, alt, title, className = '' }: PosterImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#161924] via-[#10121a] to-[#08090d] p-4 text-center ${className}`}
      >
        <Film className="h-9 w-9 text-[#f5b942]/80 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-zinc-300 line-clamp-3">{title || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
