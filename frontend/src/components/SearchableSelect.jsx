import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check, X, Plus } from 'lucide-react';

const SearchableSelect = ({
  options = [],
  value = '',
  onChange,
  placeholder = 'Pilih opsi...',
  searchPlaceholder = 'Cari...',
  onAddNew,
  addNewLabel = '+ Tambah Baru...',
  required = false,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);
  const optionsListRef = useRef(null);
  const itemRefs = useRef([]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));

  const filteredOptions = options.filter((opt) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    const labelMatch = opt.label && opt.label.toLowerCase().includes(q);
    const sublabelMatch = opt.sublabel && opt.sublabel.toLowerCase().includes(q);
    const keywordsMatch = opt.searchKeywords && opt.searchKeywords.toLowerCase().includes(q);
    return labelMatch || sublabelMatch || keywordsMatch;
  });

  // Auto focus search input and set initial highlighted index when opened
  useEffect(() => {
    if (isOpen) {
      if (searchInputRef.current) {
        searchInputRef.current.focus();
      }
      const currentIdx = filteredOptions.findIndex((opt) => String(opt.value) === String(value));
      setHighlightedIndex(currentIdx >= 0 ? currentIdx : 0);
    } else {
      setSearchTerm('');
      setHighlightedIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [searchTerm]);

  useEffect(() => {
    if (isOpen && itemRefs.current[highlightedIndex]) {
      itemRefs.current[highlightedIndex].scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [highlightedIndex, isOpen]);

  const handleSelect = (optValue) => {
    onChange(optValue);
    setIsOpen(false);
  };

  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filteredOptions.length > 0) {
        setHighlightedIndex((prev) => (prev < filteredOptions.length - 1 ? prev + 1 : 0));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredOptions.length > 0) {
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : filteredOptions.length - 1));
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (filteredOptions.length > 0 && highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
        handleSelect(filteredOptions[highlightedIndex].value);
      } else if (onAddNew && filteredOptions.length === 0) {
        setIsOpen(false);
        onAddNew();
      }
    } else if (e.key === 'Tab') {
      if (filteredOptions.length > 0 && highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
        handleSelect(filteredOptions[highlightedIndex].value);
      } else {
        setIsOpen(false);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
    }
  };

  return (
    <div className={`relative ${className}`} ref={containerRef} onKeyDown={handleKeyDown}>
      {required && (
        <input
          type="text"
          value={value}
          onChange={() => {}}
          required
          tabIndex={-1}
          className="sr-only"
        />
      )}

      {/* Select Trigger Button (Matches Light Warm & Dark Forest Palette) */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full bg-[#F8F7F2] dark:bg-[#223B35] border rounded-xl px-3.5 py-2.5 text-xs flex items-center justify-between transition-all text-left select-none focus:outline-none ${
          isOpen
            ? 'border-[#0F766E] ring-2 ring-[#0F766E]/20 dark:border-[#8DD6BB]'
            : 'border-[#E4E5DC] dark:border-[#355047] hover:border-[#0F766E]/50 dark:hover:border-[#8DD6BB]/50'
        }`}
      >
        <span className={selectedOption ? 'text-[#27332F] dark:text-[#F1F5F2] font-semibold truncate' : 'text-[#718078] dark:text-[#829A8F] truncate'}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className={`w-4 h-4 shrink-0 ml-2 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#0F766E] dark:text-[#8DD6BB]' : 'text-[#718078] dark:text-[#829A8F]'}`} />
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1.5 rounded-xl bg-white dark:bg-[#1D332E] border border-[#E4E5DC] dark:border-[#355047] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Search Box */}
          <div className="p-2.5 border-b border-[#E4E5DC] dark:border-[#355047] bg-[#F8F7F2] dark:bg-[#142522] sticky top-0 z-10">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#718078] dark:text-[#829A8F] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] rounded-lg pl-8 pr-7 py-1.5 text-xs text-[#27332F] dark:text-[#F1F5F2] placeholder-[#718078] dark:placeholder-[#829A8F] focus:border-[#0F766E] focus:outline-none"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#718078] hover:text-[#27332F] dark:text-[#829A8F] dark:hover:text-[#F1F5F2] p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <div className="text-[10px] text-[#718078] dark:text-[#829A8F] mt-1.5 px-0.5 flex items-center justify-between">
              <span>
                Navigasi: <kbd className="px-1 py-0.5 rounded bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] text-[#27332F] dark:text-[#B8CCC3] text-[9px] font-mono">↑</kbd> <kbd className="px-1 py-0.5 rounded bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] text-[#27332F] dark:text-[#B8CCC3] text-[9px] font-mono">↓</kbd> & <kbd className="px-1 py-0.5 rounded bg-white dark:bg-[#223B35] border border-[#E4E5DC] dark:border-[#355047] text-[#27332F] dark:text-[#B8CCC3] text-[9px] font-mono">Enter</kbd>
              </span>
              {filteredOptions.length > 0 && (
                <span className="font-mono font-bold text-[#0F766E] dark:text-[#8DD6BB]">
                  {highlightedIndex + 1}/{filteredOptions.length}
                </span>
              )}
            </div>
          </div>

          {/* Options List */}
          <div ref={optionsListRef} className="max-h-60 overflow-y-auto divide-y divide-[#F4F2EB] dark:divide-[#355047]/60 p-1.5 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-center text-xs text-[#718078] dark:text-[#829A8F] italic">
                Tidak ada opsi yang cocok dengan "{searchTerm}"
              </div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = String(opt.value) === String(value);
                const isHighlighted = idx === highlightedIndex;
                return (
                  <div
                    key={opt.value}
                    ref={(el) => (itemRefs.current[idx] = el)}
                    onClick={() => handleSelect(opt.value)}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`px-3 py-2 rounded-lg text-xs cursor-pointer flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'bg-[#DDF3EC] dark:bg-[#31584C] text-[#0F766E] dark:text-[#8DD6BB] font-bold border border-[#BBE5D7] dark:border-[#355047]'
                        : isHighlighted
                        ? 'bg-[#F4F2EB] dark:bg-[#2B4840] text-[#27332F] dark:text-[#F1F5F2] font-semibold'
                        : 'text-[#27332F] dark:text-[#B8CCC3] hover:bg-[#F8F7F2] dark:hover:bg-[#2B4840]/70'
                    }`}
                  >
                    <div className="truncate pr-2">
                      <div className="flex items-center space-x-1.5">
                        <span className="truncate">{opt.label}</span>
                      </div>
                      {opt.sublabel && (
                        <div className={`text-[10px] font-normal truncate mt-0.5 ${isSelected ? 'text-[#16845B] dark:text-[#B8CCC3]' : 'text-[#718078] dark:text-[#829A8F]'}`}>
                          {opt.sublabel}
                        </div>
                      )}
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-[#0F766E] dark:text-[#8DD6BB] shrink-0" />}
                  </div>
                );
              })
            )}

            {/* Quick Add Option */}
            {onAddNew && (
              <div
                onClick={() => {
                  setIsOpen(false);
                  onAddNew();
                }}
                className="px-3 py-2 rounded-lg text-xs cursor-pointer flex items-center space-x-1.5 text-[#0F766E] dark:text-[#8DD6BB] hover:bg-[#DDF3EC] dark:hover:bg-[#31584C]/60 font-bold border-t border-[#E4E5DC] dark:border-[#355047] mt-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{addNewLabel}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchableSelect;
