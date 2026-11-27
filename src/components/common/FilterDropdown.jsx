import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function FilterDropdown({
  label,
  options = [],
  value,
  onChange,
  icon: Icon,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(opt => opt.value === value) || { label: 'All', value: 'all' };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-content-primary bg-white border border-border rounded-lg hover:bg-surface-subtle focus:outline-none focus:ring-1 focus:ring-teal transition-colors"
      >
        {Icon && <Icon className="w-3.5 h-3.5 text-content-secondary" />}
        <span className="text-content-secondary">{label}:</span>
        <span className="font-semibold text-content-primary">{selectedOption.label}</span>
        <ChevronDown className="w-3.5 h-3.5 text-content-secondary ml-1" />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-1.5 w-48 bg-white border border-border rounded-lg shadow-dropdown z-30 py-1 text-xs">
          {options.map((option) => (
            <button
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-surface-subtle transition-colors"
            >
              <span className={option.value === value ? 'font-semibold text-teal' : 'text-content-primary'}>
                {option.label}
              </span>
              {option.value === value && (
                <Check className="w-3.5 h-3.5 text-teal" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
