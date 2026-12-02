import React from 'react';
import { ShoppingBag, Clock, MapPin, Globe, ChevronDown } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { isBranchOpen, DAY_NAMES } from '../services/api';

export default function Header() {
  const { branches, currentBranch, selectBranch, lang, setLang, t, cartCount, setIsCartOpen } = useStore();
  if (!currentBranch) return null;

  const { isOpen, today, dayIdx } = isBranchOpen(currentBranch.schedule);
  const dayLabel = (DAY_NAMES[lang] || DAY_NAMES.es)[dayIdx];
  const hoursLabel = today?.closed ? t.closedNow : `${today?.open || '--:--'} - ${today?.close || '--:--'}`;

  return (
    <header className="relative border-b border-white/10" style={{ backgroundColor: 'var(--color-surface)' }}>
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          {branches.length > 1 && (
            <div className="relative flex items-center">
              <MapPin className="w-4 h-4 mr-1.5" style={{ color: 'var(--color-primary)' }} />
              <select
                value={currentBranch.id}
                onChange={(e) => {
                  const found = branches.find((b) => b.id === e.target.value);
                  if (found) selectBranch(found);
                }}
                className="bg-black/30 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id} className="bg-zinc-900 text-white">
                    {t.branch}: {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <div className="flex items-center bg-black/30 border border-white/15 rounded-lg p-0.5 text-xs">
            <Globe className="w-3.5 h-3.5 mx-1.5 opacity-70" />
            {[{ code: 'es', label: 'ES' }, { code: 'en', label: 'EN' }, { code: 'zh', label: '\u4e2d\u6587' }].map((item) => (
              <button
                key={item.code}
                onClick={() => setLang(item.code)}
                className={`px-2 py-1 rounded-md font-bold transition ${lang === item.code ? 'text-black' : 'opacity-75 hover:opacity-100'}`}
                style={lang === item.code ? { backgroundColor: 'var(--color-primary)' } : {}}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-sm text-black shadow-lg transition hover:scale-105 cursor-pointer"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{cartCount}</span>
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 md:py-12 flex flex-col items-center text-center">
        {currentBranch.logo_url && (
          <img src={currentBranch.logo_url} alt={currentBranch.name} className="w-24 h-24 md:w-28 md:h-28 rounded-2xl object-cover border-2 shadow-xl mb-4" style={{ borderColor: 'var(--color-primary)' }} />
        )}
        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-2">{currentBranch.name}</h1>
        {currentBranch.slogan && <p className="text-base md:text-lg opacity-80 max-w-xl mb-4">{currentBranch.slogan}</p>}
        <div className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2 rounded-full bg-black/35 border border-white/10 text-xs md:text-sm mb-6">
          <span className="flex items-center gap-1.5 font-bold">
            <span className={`w-2.5 h-2.5 rounded-full ${isOpen ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
            <span className={isOpen ? 'text-emerald-400' : 'text-rose-400'}>{isOpen ? t.openNow : t.closedNow}</span>
          </span>
          <span className="opacity-40">|</span>
          <span className="flex items-center gap-1 opacity-90">
            <Clock className="w-3.5 h-3.5" style={{ color: 'var(--color-secondary)' }} />
            <strong>{dayLabel}:</strong> {hoursLabel}
          </span>
        </div>
        <button
          onClick={() => document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' })}
          className="inline-flex items-center gap-2 px-7 py-3 rounded-xl font-bold text-black text-sm md:text-base shadow-lg transition hover:brightness-110 cursor-pointer"
          style={{ backgroundColor: 'var(--color-primary)' }}
        >
          <span>{t.viewMenu}</span>
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
