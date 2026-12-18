import {
  ChevronDown,
  Search,
  X,
} from 'lucide-react';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  keywords?: string[];
  badge?: string;
}

interface SearchableSelectProps {
  label?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  clearable?: boolean;
  helperText?: string;
  error?: string;
  compact?: boolean;
  className?: string;
  id?: string;
}

function normalize(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function SearchableSelect({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search…',
  disabled = false,
  clearable = false,
  helperText,
  error,
  compact = false,
  className = '',
  id,
}: SearchableSelectProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selected = options.find((option) => option.value === value) ?? null;
  const filtered = useMemo(() => {
    const search = normalize(query);
    if (!search) return options;
    return options.filter((option) => {
      const haystack = normalize(
        [option.label, option.description, option.badge, ...(option.keywords ?? [])]
          .filter(Boolean)
          .join(' '),
      );
      return haystack.includes(search) || search.split(/\s+/).every((part) => haystack.includes(part));
    });
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const selectedIndex = filtered.findIndex((option) => option.value === value);
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    requestAnimationFrame(() => inputRef.current?.focus());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const active = listRef.current?.querySelector<HTMLElement>(
      `[data-option-index="${activeIndex}"]`,
    );
    active?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  const selectOption = (option: SelectOption) => {
    onChange(option.value);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) =>
        filtered.length ? Math.min(current + 1, filtered.length - 1) : 0,
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      const option = filtered[activeIndex];
      if (option) selectOption(option);
    } else if (event.key === 'Escape') {
      setOpen(false);
      setQuery('');
      inputRef.current?.blur();
    }
  };

  return (
    <div
      ref={rootRef}
      className={`field searchable ${compact ? 'searchable--compact' : ''} ${className}`}
    >
      {label && (
        <label className="field-label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <div
        className={`searchable-control ${open ? 'is-open' : ''} ${error ? 'has-error' : ''} ${
          disabled ? 'is-disabled' : ''
        }`}
        onClick={() => {
          if (disabled) return;
          if (!open) setOpen(true);
          inputRef.current?.focus();
        }}
      >
        <Search size={compact ? 14 : 16} className="searchable-leading" aria-hidden="true" />
        {open ? (
          <input
            ref={inputRef}
            id={inputId}
            role="combobox"
            aria-expanded={open}
            aria-controls={`${inputId}-listbox`}
            aria-autocomplete="list"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={searchPlaceholder}
            disabled={disabled}
            autoComplete="off"
          />
        ) : (
          <button
            type="button"
            className={`searchable-value ${selected ? '' : 'is-placeholder'}`}
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded="false"
          >
            <span className="searchable-value-text">
              {selected ? selected.label : placeholder}
            </span>
          </button>
        )}
        {clearable && selected && !disabled ? (
          <button
            type="button"
            className="searchable-clear"
            aria-label="Clear selection"
            onClick={(event) => {
              event.stopPropagation();
              onChange('');
              setQuery('');
              setOpen(false);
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
      {open && !disabled && (
        <div
          ref={listRef}
          className="searchable-menu"
          id={`${inputId}-listbox`}
          role="listbox"
        >
          {filtered.length ? (
            filtered.map((option, index) => (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={option.value === value}
                data-option-index={index}
                className={`searchable-option ${
                  index === activeIndex ? 'is-active' : ''
                } ${option.value === value ? 'is-selected' : ''}`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={(event) => {
                  event.stopPropagation();
                  selectOption(option);
                }}
              >
                <span className="searchable-option-main">
                  {option.badge && (
                    <span className="option-badge">{option.badge}</span>
                  )}
                  <span>{option.label}</span>
                </span>
                {option.description && (
                  <span className="searchable-option-desc">{option.description}</span>
                )}
              </button>
            ))
          ) : (
            <div className="searchable-empty">
              No match for “{query}”. Try a shorter term.
            </div>
          )}
        </div>
      )}
      {helperText && !error && <span className="field-help">{helperText}</span>}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
