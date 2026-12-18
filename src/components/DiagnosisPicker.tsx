import { Check, ChevronDown, Search, X } from 'lucide-react';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Icd11Entry } from '../types';
import { getIcd11ByCode, searchIcd11 } from '../lib/icd11';

interface DiagnosisPickerProps {
  label?: string;
  value: string;
  originalText?: string;
  onChange: (entry: Icd11Entry | null, typedText: string) => void;
  placeholder?: string;
  error?: string;
  compact?: boolean;
  clearable?: boolean;
}

export function DiagnosisPicker({
  label,
  value,
  originalText,
  onChange,
  placeholder = 'Search malaria, high BP, TB, ICD-11 code…',
  error,
  compact = false,
  clearable = true,
}: DiagnosisPickerProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = getIcd11ByCode(value);
  const results = useMemo(() => searchIcd11(query, compact ? 8 : 10), [query, compact]);

  useEffect(() => {
    if (!open) return;
    const handler = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('pointerdown', handler);
    return () => document.removeEventListener('pointerdown', handler);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  const choose = (entry: Icd11Entry) => {
    const typed = query.trim();
    onChange(entry, typed || originalText || entry.shortTitle);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((current) => Math.min(current + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      const entry = results[activeIndex];
      if (entry) choose(entry);
    } else if (event.key === 'Escape') {
      setOpen(false);
      setQuery('');
    }
  };

  return (
    <div ref={rootRef} className={`field diagnosis-picker ${compact ? 'diagnosis-picker--compact' : ''}`}>
      {label && (
        <label className="field-label" htmlFor={id}>
          {label}
        </label>
      )}
      <div
        className={`searchable-control diagnosis-control ${open ? 'is-open' : ''} ${
          error ? 'has-error' : ''
        }`}
        onClick={() => {
          if (!open) setOpen(true);
          inputRef.current?.focus();
        }}
      >
        <Search size={compact ? 14 : 16} className="searchable-leading" aria-hidden="true" />
        {open ? (
          <input
            ref={inputRef}
            id={id}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            autoComplete="off"
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
          />
        ) : (
          <button type="button" className="searchable-value" aria-haspopup="listbox">
            {selected ? (
              <span className="diagnosis-selected-text">
                <span className="icd-chip">{selected.code}</span>
                <span>{selected.shortTitle}</span>
              </span>
            ) : (
              <span className="is-placeholder">{placeholder}</span>
            )}
          </button>
        )}
        {clearable && selected && !open ? (
          <button
            type="button"
            className="searchable-clear"
            aria-label="Clear diagnosis"
            onClick={(event) => {
              event.stopPropagation();
              onChange(null, '');
            }}
          >
            <X size={14} />
          </button>
        ) : (
          <ChevronDown
            size={compact ? 14 : 16}
            className={`searchable-chevron ${open ? 'is-open' : ''}`}
            aria-hidden="true"
          />
        )}
      </div>
      {!compact && selected && originalText && (
        <span className="mapping-note">
          <Check size={13} aria-hidden="true" />
          “{originalText}” normalised to <strong>{selected.code}</strong>
          {selected.title !== selected.shortTitle ? ` — ${selected.title}` : ''}
        </span>
      )}
      {error && <span className="field-error">{error}</span>}
      {open && (
        <div className="searchable-menu diagnosis-menu" role="listbox">
          {!query.trim() && (
            <div className="menu-hint">Common conditions · type any local term to search</div>
          )}
          {results.length ? (
            results.map((entry, index) => (
              <button
                key={entry.code}
                type="button"
                role="option"
                aria-selected={entry.code === value}
                className={`searchable-option diagnosis-option ${
                  index === activeIndex ? 'is-active' : ''
                }`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={(event) => {
                  event.stopPropagation();
                  choose(entry);
                }}
              >
                <span className="diagnosis-option-head">
                  <span className="icd-chip">{entry.code}</span>
                  <strong>{entry.shortTitle}</strong>
                  {query && entry.score > 0 && (
                    <span className="match-score">
                      {Math.round(entry.score * 100)}%
                    </span>
                  )}
                </span>
                <span className="searchable-option-desc">{entry.title}</span>
                <span className="diagnosis-option-meta">{entry.chapter}</span>
              </button>
            ))
          ) : (
            <div className="searchable-empty">
              No ICD-11 match for “{query}”. Try a shorter clinical term.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
