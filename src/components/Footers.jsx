import React from 'react';
import { MapPin, Clock, Navigation, MessageCircle, Camera, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DAY_NAMES } from '../services/api';

export function MainFooter() {
  const { currentBranch, lang, t, setIsAdminOpen } = useStore();
  if (!currentBranch) return null;

  const days = DAY_NAMES[lang] || DAY_NAMES.es;
  const schedule = currentBranch.schedule || {};
  const waUrl = `https://wa.me/${currentBranch.whatsapp}`;

  return (
    <footer className="border-t border-white/10 mt-12 pb-20" style={{ backgroundColor: 'var(--color-surface)' }}>
      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Visitanos + Horarios */}
        <div className="space-y-3">
          <h3 className="text-lg font-extrabold flex items-center gap-2" style={{ color: 'var(--color-primary)' }}>
            <Clock className="w-5 h-5" />
            {t.visitUs}
          </h3>
          <ul className="space-y-1.5 text-xs md:text-sm">
            {[1, 2, 3, 4, 5, 6, 0].map((idx) => {
              const slot = schedule[String(idx)];
              return (
                <li key={idx} className="flex justify-between border-b border-white/5 pb-1">
                  <span className="font-semibold opacity-85">{days[idx]}</span>
                  <span className={slot?.closed ? 'text-rose-400 font-semibold' : 'opacity-80'}>
                    {slot?.closed ? t.closedNow : `${slot?.open || '12:00'} - ${slot?.close || '23:59'}`}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Dónde estamos + Cómo llegar */}
        <div className="space-y-3">
          <h3 className="text-lg font-extrabold flex items-center gap-2" style={{ color: 'var(--color-primary)' }}>
            <MapPin className="w-5 h-5" />
            {t.whereWeAre}
          </h3>
          <p className="text-sm opacity-85">{currentBranch.address}</p>
          {currentBranch.maps_url && (
            <a
              href={currentBranch.maps_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-black shadow transition hover:brightness-110"
              style={{ backgroundColor: 'var(--color-secondary)' }}
            >
              <Navigation className="w-4 h-4" />
              {t.howToGetThere}
            </a>
          )}
        </div>

        {/* Contacto directo WhatsApp & Camera */}
        <div className="space-y-3">
          <h3 className="text-lg font-extrabold" style={{ color: 'var(--color-primary)' }}>
            Contacto & Redes
          </h3>
          <div className="flex flex-col gap-2.5">
            {currentBranch.whatsapp && (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-black font-bold text-sm hover:brightness-110 transition"
              >
                <MessageCircle className="w-4 h-4" />
                {t.writeWhatsapp}
              </a>
            )}
            {currentBranch.Camera && (
              <a
                href={currentBranch.Camera}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 font-bold text-sm hover:bg-white/10 transition"
              >
                <Camera className="w-4 h-4" />
                Camera
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Branding Oestack + Botón Administrar */}
      <div className="border-t border-white/10 py-6 px-4 text-center space-y-2.5">
        <div>
          <a
            href="https://oestack.com"
            target="_blank"
            rel="noreferrer"
            className="text-sm font-extrabold hover:underline"
            style={{ color: 'var(--color-primary)' }}
          >
            {t.designedBy}
          </a>
        </div>
        <div>
          <a
            href="https://www.oestack.com/menu-digital"
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs font-bold px-3.5 py-1.5 rounded-full border transition hover:scale-105"
            style={{ borderColor: 'var(--color-secondary)', color: 'var(--color-secondary)' }}
          >
            {t.wantStore}
          </a>
        </div>
        <div className="pt-2">
          <button
            onClick={() => { window.history.pushState({}, '', '/admin'); window.dispatchEvent(new PopStateEvent('popstate')); setIsAdminOpen(true); }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs opacity-75 hover:opacity-100 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {t.adminBtn}
          </button>
        </div>
      </div>
    </footer>
  );
}

export function GlobalStickyFooter() {
  const { currentBranch, t } = useStore();
  if (!currentBranch) return null;

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-40 border-t border-white/15 backdrop-blur-md px-4 py-2.5"
      style={{ backgroundColor: 'color-mix(in srgb, var(--color-surface) 92%, transparent)' }}
    >
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 text-xs">
        {/* Izquierda: Redes + WhatsApp */}
        <div className="flex items-center gap-2">
          {currentBranch.Camera && (
            <a href={currentBranch.Camera} target="_blank" rel="noreferrer" aria-label="Camera" className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20">
              <Camera className="w-4 h-4" />
            </a>
          )}
          {currentBranch.whatsapp && (
            <a href={`https://wa.me/${currentBranch.whatsapp}`} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30">
              <MessageCircle className="w-4 h-4" />
            </a>
          )}
        </div>

        {/* Centro: Título del local */}
        <div className="font-extrabold truncate text-center px-2">
          {currentBranch.name}
        </div>

        {/* Derecha: Diseñado por Oestack + Quiero una tienda */}
        <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 sm:gap-3 text-[11px] text-right">
          <a href="https://oestack.com" target="_blank" rel="noreferrer" className="font-bold hover:underline" style={{ color: 'var(--color-primary)' }}>
            Oestack
          </a>
          <a href="https://www.oestack.com/menu-digital" target="_blank" rel="noreferrer" className="opacity-85 hover:opacity-100 underline hidden md:inline" style={{ color: 'var(--color-secondary)' }}>
            {t.wantStore}
          </a>
        </div>
      </div>
    </div>
  );
}

