'use client';

import { useState } from 'react';

interface Props {
  value: number;
  max?: number;
  size?: number;
  interactive?: boolean;
  onChange?: (v: number) => void;
}

export default function StarRating({ value, max = 5, size = 20, interactive = false, onChange }: Props) {
  const [hovered, setHovered] = useState(0);
  const display = hovered || value;

  return (
    <span className="inline-flex gap-0.5" role={interactive ? 'radiogroup' : undefined} aria-label={`${value} out of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => {
        const star = i + 1;
        const filled = star <= display;
        return (
          <span
            key={star}
            role={interactive ? 'radio' : undefined}
            aria-checked={interactive ? star === value : undefined}
            aria-label={interactive ? `${star} star${star > 1 ? 's' : ''}` : undefined}
            style={{ fontSize: size, lineHeight: 1, cursor: interactive ? 'pointer' : 'default', color: filled ? '#f59e0b' : '#d1d5db' }}
            onMouseEnter={interactive ? () => setHovered(star) : undefined}
            onMouseLeave={interactive ? () => setHovered(0) : undefined}
            onClick={interactive && onChange ? () => onChange(star) : undefined}
          >
            ★
          </span>
        );
      })}
    </span>
  );
}
