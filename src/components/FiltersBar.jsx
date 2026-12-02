import React, { useEffect, useState } from 'react';
import { Search, X, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function FiltersBar({ selectedCategory, setSelectedCategory, searchQuery, setSearchQuery, activeFilters, setActiveFilters }) {
  const { categories, t } = useStore();
  const visibleCategories = (categories || []).filter((c) => c.active !== false);
  const [localInput, setLocalInput] = useState(searchQuery);

  useEffect(() => {
    const timer = setTimeout(() => setSearchQuery(localInput), 300);
    return () => clearTimeout(timer);
  }, [localInput, setSearchQuery]);

  const toggleFilter = (key) => {
    setActiveFilters((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]));
  };

  const filterChips = [
    { key: 'Apto Vegano', label: t.filterVegan },
    { key: 'Sin TACC', label: t.filterGlutenFree },
    { key: 'Sin Lactosa', label: t.filterLactoseFree },
    { key: 'OFFER', label: t.filterOffers },
  ];

  return (
    <section id="catalogo" className="sticky top-0 z-20 backdrop-blur-md border-b border-white/10 py-4 px-4" style={{ backgroundColor: 'color-mix(in srgb, var(--color-bg) 88%, transparent)' }}>
      <div className="max-w-6xl mx-auto space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-4 py-2 rounded-xl text-xs md:text-sm font-bold whitespace-nowrap transition cursor-pointer ${selectedCategory === 'ALL' ? 'text-black shadow' : 'bg-white/5 hover:bg-white/10 opacity-85'}`}
            style={selectedCategory === 'ALL' ? { backgroundColor: 'var(--color-primary)' } : {}}
          >
            {t.allCategories}
          </button>
          {visibleCategories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-xl text-xs md:text-sm font-bold whitespace-nowrap transition cursor-pointer ${selectedCategory === cat.id ? 'text-black shadow' : 'bg-white/5 hover:bg-white/10 opacity-85'}`}
              style={selectedCategory === cat.id ? { backgroundColor: 'var(--color-primary)' } : {}}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={localInput}
              onChange={(e) => setLocalInput(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white/5 border border-white/15 text-sm focus:outline-none focus:border-white/40"
            />
            {localInput && (
              <button onClick={() => { setLocalInput(''); setSearchQuery(''); }} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            {filterChips.map((chip) => {
              const active = activeFilters.includes(chip.key);
              return (
                <button
                  key={chip.key}
                  onClick={() => toggleFilter(chip.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition cursor-pointer ${active ? 'border-transparent text-black' : 'border-white/15 bg-white/5 opacity-80 hover:opacity-100'}`}
                  style={active ? { backgroundColor: 'var(--color-secondary)' } : {}}
                >
                  {chip.key === 'OFFER' && <Sparkles className="w-3 h-3" />}
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
