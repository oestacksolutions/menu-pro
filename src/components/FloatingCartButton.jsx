import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatARS } from '../services/api';

export default function FloatingCartButton() {
  const { cart, cartSubtotal, setIsCartOpen, t } = useStore();
  const totalItems = cart.reduce((acc, item) => acc + Number(item.qty || 1), 0);

  if (totalItems === 0) return null;

  return (
    <button
      type="button"
      onClick={() => setIsCartOpen(true)}
      className="fixed bottom-14 right-4 z-40 inline-flex items-center gap-3 px-5 py-3.5 rounded-full font-extrabold text-sm text-black shadow-2xl border border-black/20 transition hover:scale-105 cursor-pointer"
      style={{ backgroundColor: 'var(--color-primary)' }}
    >
      <ShoppingBag className="w-5 h-5" />
      <span>{t.cartTitle} ({totalItems})</span>
      <span className="px-2.5 py-0.5 rounded-full bg-black/15 text-xs">
        {formatARS(cartSubtotal)}
      </span>
    </button>
  );
}
