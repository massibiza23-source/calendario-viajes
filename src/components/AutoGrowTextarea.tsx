import React, {useLayoutEffect, useRef} from 'react';

interface AutoGrowTextareaProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  minHeightPx?: number;
}

export const AutoGrowTextarea: React.FC<AutoGrowTextareaProps> = ({
  value,
  onChange,
  minHeightPx,
  rows = 1,
  className = '',
  style,
  ...rest
}) => {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = minHeightPx ? Math.max(el.scrollHeight, minHeightPx) : el.scrollHeight;
    el.style.height = `${nextHeight}px`;
  }, [value, minHeightPx, rows]);

  return (
    <textarea
      ref={ref}
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={style}
      className={`overflow-hidden ${className}`}
      {...rest}
    />
  );
};
