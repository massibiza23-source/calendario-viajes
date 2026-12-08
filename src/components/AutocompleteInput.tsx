import React, {useLayoutEffect, useMemo, useRef, useState} from 'react';
import {normalizeText} from '../data/placeSuggestions';

interface AutocompleteInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  suggestions: string[];
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  maxSuggestions?: number;
  multiline?: boolean;
  onSubmit?: () => void;
}

export const AutocompleteInput: React.FC<AutocompleteInputProps> = ({
  id,
  value,
  onChange,
  suggestions,
  placeholder,
  ariaLabel,
  className = '',
  maxSuggestions = 7,
  multiline = false,
  onSubmit,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    if (!multiline) return;
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value, multiline]);

  const filtered = useMemo(() => {
    const q = normalizeText(value);
    if (!q) {
      return suggestions.slice(0, maxSuggestions);
    }
    const startsWith: string[] = [];
    const contains: string[] = [];

    for (const item of suggestions) {
      const norm = normalizeText(item);
      if (norm === q) continue;
      if (norm.startsWith(q)) {
        startsWith.push(item);
      } else if (norm.includes(q)) {
        contains.push(item);
      }
      if (startsWith.length + contains.length >= maxSuggestions) break;
    }

    return [...startsWith, ...contains].slice(0, maxSuggestions);
  }, [value, suggestions, maxSuggestions]);

  const handleSelect = (item: string) => {
    onChange(item);
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!isOpen || filtered.length === 0) {
      if (e.key === 'ArrowDown' && filtered.length > 0 && !multiline) {
        setIsOpen(true);
        setHighlightedIndex(0);
      } else if (e.key === 'Enter' && !multiline && onSubmit) {
        e.preventDefault();
        onSubmit();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev <= 0 ? filtered.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && highlightedIndex >= 0 && filtered[highlightedIndex]) {
      e.preventDefault();
      handleSelect(filtered[highlightedIndex]);
    } else if (e.key === 'Enter' && !multiline && onSubmit) {
      e.preventDefault();
      setIsOpen(false);
      onSubmit();
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  const sharedEvents = {
    onFocus: () => {
      setIsOpen(true);
      setHighlightedIndex(-1);
    },
    onBlur: () => {
      window.setTimeout(() => {
        setIsOpen(false);
        setHighlightedIndex(-1);
      }, 120);
    },
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      onChange(e.target.value);
      setIsOpen(true);
      setHighlightedIndex(-1);
    },
    onKeyDown: handleKeyDown,
  };

  return (
    <div className="relative">
      {multiline ? (
        <textarea
          ref={textareaRef}
          id={id}
          rows={1}
          autoComplete="off"
          role="combobox"
          aria-expanded={isOpen && filtered.length > 0}
          aria-autocomplete="list"
          aria-controls={`${id}-listbox`}
          aria-label={ariaLabel}
          value={value}
          placeholder={placeholder}
          className={`block resize-none overflow-hidden leading-snug ${className}`}
          {...sharedEvents}
        />
      ) : (
        <input
          ref={inputRef}
          id={id}
          type="text"
          autoComplete="off"
          role="combobox"
          aria-expanded={isOpen && filtered.length > 0}
          aria-autocomplete="list"
          aria-controls={`${id}-listbox`}
          aria-label={ariaLabel}
          value={value}
          placeholder={placeholder}
          className={className}
          {...sharedEvents}
        />
      )}

      {isOpen && filtered.length > 0 && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          className="absolute left-0 right-0 z-40 mt-1 max-h-52 overflow-y-auto rounded-xl border border-stone-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
        >
          {filtered.map((item, idx) => {
            const active = idx === highlightedIndex;
            return (
              <li
                key={item}
                role="option"
                aria-selected={active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(item);
                }}
                className={`cursor-pointer px-3 py-2 text-sm transition-colors ${
                  active
                    ? 'bg-blue-50 font-medium text-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
                    : 'text-stone-800 hover:bg-stone-100 dark:text-zinc-200 dark:hover:bg-zinc-800'
                }`}
              >
                {item}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
