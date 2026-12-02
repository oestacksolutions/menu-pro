import React, { useState } from 'react';
import { X, Plus, Minus, Check, Leaf } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getFinalPrice, formatARS } from '../services/api';

export default function ProductModal({ modalData, onClose }) {
  const { addToCart, t } = useStore();
  if (!modalData?.product) return null;

  const { product, initialVariantIdx = 0 } = modalData;
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const extras = Array.isArray(product.extras) ? product.extras : [];
  const [variantIdx, setVariantIdx] = useState(initialVariantIdx);
  const [selectedExtras, setSelectedExtras] = useState([]);
  const [qty, setQty] = useState(1);

  const chosenVariant = variants[variantIdx] || null;
  const extrasSum = selectedExtras.reduce((acc, e) => acc + Number(e.price || 0), 0);
  const pricing = getFinalPrice(product, chosenVariant?.price_delta || 0, extrasSum);

  const toggleExtra = (extra) => {
    setSelectedExtras((prev) => (prev.some((e) => e.name === extra.name) ? prev.filter((e) => e.name !== extra.name) : [...prev, extra]));
  };

  const handleConfirm = () => {
    addToCart({ productId: product.id, title: product.title, image_url: product.image_url, variant: chosenVariant, extras: selectedExtras, unitPrice: pricing.finalPrice, qty });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl border border-white/15 overflow-hidden shadow-2xl max-h-[90vh] flex flex-col" style={{ backgroundColor: 'var(--color-surface)' }} onClick={(e) => e.stopPropagation()}>
        <div className="relative h-52 bg-black/40">
          {product.image_url && <img src={product.image_url} alt={product.title} className="w-full h-full object-cover" />}
          <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-full bg-black/70 text-white hover:bg-black cursor-pointer"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          <div>
            <h3 className="text-xl font-extrabold">{product.title}</h3>
            {product.description && <p className="text-sm opacity-75 mt-1">{product.description}</p>}
            {Array.isArray(product.nutrition_tags) && product.nutrition_tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {product.nutrition_tags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs bg-emerald-500/15 text-emerald-300"><Leaf className="w-3 h-3" /> {tag}</span>
                ))}
              </div>
            )}
          </div>
          {variants.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider opacity-70">{t.variants}</label>
              <div className="grid grid-cols-2 gap-2">
                {variants.map((v, idx) => (
                  <button key={v.name} type="button" onClick={() => setVariantIdx(idx)} className={`p-2.5 rounded-xl border text-left text-sm font-semibold flex justify-between items-center transition cursor-pointer ${variantIdx === idx ? 'border-transparent text-black' : 'border-white/15 bg-black/20'}`} style={variantIdx === idx ? { backgroundColor: 'var(--color-primary)' } : {}}>
                    <span>{v.name}</span>
                    {Number(v.price_delta) > 0 && <span>+{formatARS(v.price_delta)}</span>}
                  </button>
                ))}
              </div>
            </div>
          )}
          {extras.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider opacity-70">{t.extras}</label>
              <div className="space-y-2">
                {extras.map((ext) => {
                  const checked = selectedExtras.some((e) => e.name === ext.name);
                  return (
                    <button key={ext.name} type="button" onClick={() => toggleExtra(ext)} className={`w-full p-2.5 rounded-xl border text-sm flex items-center justify-between transition cursor-pointer ${checked ? 'border-white/40 bg-white/10' : 'border-white/10 bg-black/20'}`}>
                      <span className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md flex items-center justify-center border border-white/25" style={checked ? { backgroundColor: 'var(--color-primary)', color: '#000' } : {}}>{checked && <Check className="w-3.5 h-3.5" />}</span>
                        {ext.name}
                      </span>
                      <span className="font-bold">+{formatARS(ext.price)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <div className="p-4 border-t border-white/10 flex items-center justify-between gap-3 bg-black/25">
          <div className="flex items-center gap-3 bg-black/40 border border-white/15 rounded-xl px-2 py-1">
            <button onClick={() => setQty(Math.max(1, qty - 1))} className="p-1.5 hover:opacity-75 cursor-pointer"><Minus className="w-4 h-4" /></button>
            <span className="font-bold w-6 text-center">{qty}</span>
            <button onClick={() => setQty(qty + 1)} className="p-1.5 hover:opacity-75 cursor-pointer"><Plus className="w-4 h-4" /></button>
          </div>
          <button onClick={handleConfirm} className="flex-1 py-3 px-4 rounded-xl font-extrabold text-sm text-black shadow-lg transition hover:brightness-110 cursor-pointer" style={{ backgroundColor: 'var(--color-primary)' }}>
            {t.addToCart} - {formatARS(pricing.finalPrice * qty)}
          </button>
        </div>
      </div>
    </div>
  );
}
