import { useState } from 'react';
import { Package } from 'lucide-react';

interface ItemImageProps {
  src?: string;
  alt: string;
  label?: string;
  className?: string;
}

export function ItemImage({ src, alt, label, className = 'w-full h-48' }: ItemImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50 border border-slate-200 flex flex-col items-center justify-center p-4 text-center`}
        role="img"
        aria-label={alt}
      >
        <Package className="w-8 h-8 text-slate-400 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-slate-600 line-clamp-1">
          {label || 'No photograph attached'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover bg-slate-100`}
    />
  );
}
