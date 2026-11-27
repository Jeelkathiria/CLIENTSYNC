import React from 'react';
import { Search, X } from 'lucide-react';

export default function SearchInput({
  value,
  onChange,
  onClear,
  placeholder = 'Search records...',
  className = '',
  shortcut = '⌘K'
}) {
  return (
    <div className={`relative flex items-center ${className}`}>
      <Search className="w-4 h-4 text-content-muted absolute left-3 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-12 py-2 text-sm bg-white border border-border rounded-lg text-content-primary placeholder:text-content-muted focus:outline-none focus:border-teal focus:ring-1 focus:ring-teal transition-colors"
      />
      {value ? (
        <button
          onClick={onClear || (() => onChange(''))}
          className="absolute right-3 p-0.5 rounded text-content-muted hover:text-content-primary transition-colors"
          title="Clear search"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      ) : shortcut ? (
        <kbd className="hidden sm:inline-block absolute right-3 px-1.5 py-0.5 text-[10px] font-mono font-medium text-content-muted bg-surface-subtle border border-border rounded">
          {shortcut}
        </kbd>
      ) : null}
    </div>
  );
}
