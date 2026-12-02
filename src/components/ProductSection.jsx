import React, { useState } from 'react';
import { Flame, Star, Plus, Leaf } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getFinalPrice, formatARS, api } from '../services/api';

function ProductCard({ product, onSelectProduct, badge }) {
  const { addToCart, t } = useStore();
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const [selectedVarIdx, setSelectedVarIdx] = useState(0);
  const chosenVariant = variants[selectedVarIdx] || null;
  const pricing = getFinalPrice(product, chosenVariant?.price_delta || 0, 0);

  const handleQuickAdd = (e) => {
    e.stopPropagation();
    if (Array.isArray(product.extras) && product.extras.length > 0) {
      onSelectProduct(product, selectedVarIdx);
      return;
    }
    addToCart({
      productId: product.id,
      title: product.title,
      image_url: product.image_url,
      variant: chosenVariant,
      extras: [],
      unitPrice: pricing.finalPrice,
      qty: 1,
    });
  };

  return (
    <div onClick={() => onSelectProduct(product, selectedVarIdx)} className="group rounded-2xl border border-white/10 overflow-hidden flex flex-col justify-between transition hover:border-white/25 cursor-pointer shadow-md" style={{ backgroundColor: 'var(--color-surface)' }}>
      <div>
        <div className="relative h-44 w-full overflow-hidden bg-black/40">
          {product.image_url ? (
            <img src={product.image_url} alt={product.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
          ) : (
            <div className="w-full h-full flex items-center justify-center opacity-30 text-xs">Sin imagen</div>
          )}
          <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
            {badge && <span className="px-2.5 py-1 rounded-lg text-[11px] font-extrabold text-black shadow" style={{ backgroundColor: 'var(--color-secondary)' }}>{badge}</span>}
            {pricing.hasDiscount && <span className="px-2 py-1 rounded-lg text-[11px] font-extrabold bg-rose-500 text-white shadow">-{pricing.discountPercent}% {t.off}</span>}
          </div>
        </div>
        <div className="p-4 space-y-2.5">
          <h3 className="font-bold text-base md:text-lg leading-snug">{product.title}</h3>
          {product.description && <p className="text-xs md:text-sm opacity-75 line-clamp-2">{product.description}</p>}
          {Array.isArray(product.nutrition_tags) && product.nutrition_tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {product.nutrition_tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                  <Leaf className="w-3 h-3" /> {tag}
                </span>
              ))}
            </div>
          )}
          {variants.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
              {variants.map((v, idx) => (
                <button key={v.name} type="button" onClick={() => setSelectedVarIdx(idx)} className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${selectedVarIdx === idx ? 'text-black border-transparent' : 'border-white/15 bg-black/25 opacity-80 hover:opacity-100'}`} style={selectedVarIdx === idx ? { backgroundColor: 'var(--color-primary)' } : {}}>
                  {v.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-2 border-t border-white/5">
        <div>
          {pricing.hasDiscount && <span className="block text-xs line-through opacity-50">{formatARS(pricing.listPrice)}</span>}
          <span className="text-lg font-extrabold" style={{ color: 'var(--color-primary)' }}>{formatARS(pricing.finalPrice)}</span>
        </div>
        <button type="button" onClick={handleQuickAdd} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-black shadow transition hover:scale-105 cursor-pointer" style={{ backgroundColor: 'var(--color-primary)' }}>
          <Plus className="w-4 h-4" />
          <span>{Array.isArray(product.extras) && product.extras.length > 0 ? t.customize : t.addToCart}</span>
        </button>
      </div>
    </div>
  );
}

export default function ProductSection({ filteredProducts, selectedCategory, searchQuery, activeFilters, onOpenModal }) {
  const { categories, products, t } = useStore();
  const handleOpen = (prod, varIdx = 0) => {
    api.incrementProductView(prod);
    onOpenModal({ product: prod, initialVariantIdx: varIdx });
  };
  const isFiltering = selectedCategory !== 'ALL' || searchQuery.trim() !== '' || activeFilters.length > 0;
  const mostOrdered = [...products].filter((p) => Number(p.orders_count || 0) > 0).sort((a, b) => Number(b.orders_count || 0) - Number(a.orders_count || 0)).slice(0, 3);
  const featured = products.filter((p) => p.is_featured || Number(p.discount_percent || 0) > 0);

  return (
    <main className="max-w-6xl mx-auto px-4 py-8 space-y-12">
      {!isFiltering && mostOrdered.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Flame className="w-6 h-6" style={{ color: 'var(--color-primary)' }} />
            <h2 className="text-xl md:text-2xl font-extrabold">{t.mostOrdered}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {mostOrdered.map((prod) => (
              <ProductCard key={`top-${prod.id}`} product={prod} onSelectProduct={handleOpen} badge={`TOP • ${prod.orders_count} ${t.ordersBadge}`} />
            ))}
          </div>
        </section>
      )}
      {!isFiltering && featured.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Star className="w-6 h-6" style={{ color: 'var(--color-secondary)' }} />
            <h2 className="text-xl md:text-2xl font-extrabold">{t.featuredTitle}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featured.map((prod) => <ProductCard key={`feat-${prod.id}`} product={prod} onSelectProduct={handleOpen} />)}
          </div>
        </section>
      )}
      {filteredProducts.length === 0 ? (
        <div className="text-center py-16 opacity-70">{t.noResults}</div>
      ) : (
        categories.filter((c) => selectedCategory === 'ALL' || c.id === selectedCategory).map((cat) => {
          const catItems = filteredProducts.filter((p) => p.category_id === cat.id);
          if (catItems.length === 0) return null;
          return (
            <section key={cat.id} className="space-y-4">
              <h2 className="text-xl md:text-2xl font-extrabold border-b border-white/10 pb-2">{cat.name}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {catItems.map((prod) => <ProductCard key={prod.id} product={prod} onSelectProduct={handleOpen} />)}
              </div>
            </section>
          );
        })
      )}
    </main>
  );
}
