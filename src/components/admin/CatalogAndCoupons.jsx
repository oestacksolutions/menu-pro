import React, { useState } from 'react';
import { Plus, Trash2, Edit3, Upload, Tag } from 'lucide-react';
import { api, formatARS } from '../../services/api';

const NUTRITION_OPTIONS = ['Apto Vegano', 'Sin TACC', 'Sin Lactosa', 'Vegetariano'];

export default function CatalogAndCoupons({ branch, categories, products, coupons, onRefresh }) {
  const [subTab, setSubTab] = useState('products'); // 'products' | 'categories' | 'coupons'
  const [newCatName, setNewCatName] = useState('');

  // Estado formulario producto
  const emptyProduct = {
    branch_id: branch.id,
    category_id: categories[0]?.id || null,
    title: '',
    description: '',
    image_url: '',
    price: 10000,
    discount_percent: 0,
    is_featured: false,
    nutrition_tags: [],
    variants: [{ name: 'Simple', price_delta: 0 }, { name: 'Doble', price_delta: 2000 }],
    extras: [{ name: 'Extra queso', price: 1000 }],
    active: true,
  };
  const [prodForm, setProdForm] = useState(emptyProduct);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Estado formulario cupón
  const emptyCoupon = {
    branch_id: branch.id,
    code: '',
    discount_percent: 15,
    min_purchase: 0,
    applies_to_all: true,
    product_ids: [],
    active: true,
  };
  const [coupForm, setCoupForm] = useState(emptyCoupon);

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const url = await api.uploadAsset(file);
      setProdForm((prev) => ({ ...prev, image_url: url }));
    } catch (err) {
      alert('Error subiendo imagen');
    } finally {
      setUploadingImg(false);
    }
  };

  const toggleTag = (tag) => {
    setProdForm((prev) => ({
      ...prev,
      nutrition_tags: prev.nutrition_tags.includes(tag)
        ? prev.nutrition_tags.filter((x) => x !== tag)
        : [...prev.nutrition_tags, tag],
    }));
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!prodForm.title.trim()) return;
    await api.saveProduct({ ...prodForm, branch_id: branch.id, category_id: prodForm.category_id || categories[0]?.id || null });
    setProdForm({ ...emptyProduct, branch_id: branch.id, category_id: categories[0]?.id || null });
    onRefresh();
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await api.saveCategory({ branch_id: branch.id, name: newCatName.trim(), sort_order: categories.length + 1, active: true });
    setNewCatName('');
    onRefresh();
  };

  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    if (!coupForm.code.trim()) return;
    await api.saveCoupon({ ...coupForm, code: coupForm.code.trim().toUpperCase(), branch_id: branch.id });
    setCoupForm({ ...emptyCoupon, branch_id: branch.id });
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'products', label: 'Productos' },
          { id: 'categories', label: 'Categorías' },
          { id: 'coupons', label: 'Cupones' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${subTab === t.id ? 'text-black' : 'bg-white/10'}`}
            style={subTab === t.id ? { backgroundColor: 'var(--color-primary)' } : {}}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSaveProduct} className="lg:col-span-5 p-4 rounded-2xl bg-black/30 border border-white/10 space-y-3 text-xs">
            <h3 className="font-extrabold text-sm">{prodForm.id ? 'Editar Producto' : 'Nuevo Producto'}</h3>
            <input type="text" required placeholder="Título del plato" value={prodForm.title} onChange={(e) => setProdForm({ ...prodForm, title: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
            <textarea rows={2} placeholder="Descripción breve" value={prodForm.description} onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="opacity-70 block mb-1">Categoría</label>
                <select value={prodForm.category_id || ''} onChange={(e) => setProdForm({ ...prodForm, category_id: e.target.value })} className="w-full px-2 py-2 rounded-lg bg-zinc-900 border border-white/15">
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="opacity-70 block mb-1">Precio lista ($)</label>
                <input type="number" required value={prodForm.price} onChange={(e) => setProdForm({ ...prodForm, price: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="opacity-70 block mb-1">Descuento (% opcional)</label>
                <input type="number" min={0} max={90} value={prodForm.discount_percent} onChange={(e) => setProdForm({ ...prodForm, discount_percent: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
              </div>
              <label className="flex items-center gap-2 pt-5 cursor-pointer font-bold">
                <input type="checkbox" checked={prodForm.is_featured} onChange={(e) => setProdForm({ ...prodForm, is_featured: e.target.checked })} />
                Destacado / Oferta
              </label>
            </div>

            <div>
              <label className="opacity-70 block mb-1">Imagen (URL o subir archivo)</label>
              <div className="flex gap-2">
                <input type="text" placeholder="https://..." value={prodForm.image_url} onChange={(e) => setProdForm({ ...prodForm, image_url: e.target.value })} className="flex-1 px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
                <label className="px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer flex items-center gap-1 font-bold">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingImg ? '...' : 'Subir'}
                  <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
                </label>
              </div>
            </div>

            <div>
              <label className="opacity-70 block mb-1">Nutrición</label>
              <div className="flex flex-wrap gap-1.5">
                {NUTRITION_OPTIONS.map((tag) => (
                  <button key={tag} type="button" onClick={() => toggleTag(tag)} className={`px-2.5 py-1 rounded-md border cursor-pointer ${prodForm.nutrition_tags.includes(tag) ? 'bg-emerald-500 text-black border-transparent font-bold' : 'border-white/15 bg-black/25'}`}>
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl font-extrabold text-black cursor-pointer" style={{ backgroundColor: 'var(--color-primary)' }}>
                Guardar Producto
              </button>
              {prodForm.id && (
                <button type="button" onClick={() => setProdForm(emptyProduct)} className="px-3 py-2.5 rounded-xl bg-white/10 cursor-pointer">
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 space-y-2.5">
            {products.map((p) => (
              <div key={p.id} className="p-3 rounded-xl bg-black/30 border border-white/10 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  {p.image_url && <img src={p.image_url} alt={p.title} className="w-12 h-12 rounded-lg object-cover shrink-0" />}
                  <div className="min-w-0">
                    <p className="font-bold truncate">{p.title}</p>
                    <p className="opacity-70">
                      {formatARS(p.price)} {Number(p.discount_percent) > 0 ? `(-${p.discount_percent}%)` : ''} • {p.active ? 'Activo' : 'Inactivo'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={async () => { await api.saveProduct({ id: p.id, active: !p.active }); onRefresh(); }}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${p.active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}
                  >
                    {p.active ? 'ON' : 'OFF'}
                  </button>
                  <button type="button" onClick={() => setProdForm(p)} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer">
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={async () => { await api.deleteProduct(p.id); onRefresh(); }} className="p-2 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'categories' && (
        <div className="max-w-xl space-y-4 text-xs">
          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input type="text" required placeholder="Nueva categoría (Ej: Combos)" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} className="flex-1 px-3 py-2.5 rounded-xl bg-black/40 border border-white/15" />
            <button type="submit" className="px-4 py-2.5 rounded-xl font-extrabold text-black flex items-center gap-1 cursor-pointer" style={{ backgroundColor: 'var(--color-primary)' }}>
              <Plus className="w-4 h-4" /> Agregar
            </button>
          </form>
          <div className="space-y-2">
            {categories.map((c) => (
              <div key={c.id} className="p-3 rounded-xl bg-black/30 border border-white/10 flex items-center justify-between">
                <span className="font-bold">{c.name}</span>
                <div className="flex gap-2">
                  <button type="button" onClick={async () => { await api.saveCategory({ id: c.id, active: !c.active }); onRefresh(); }} className="px-2.5 py-1 rounded bg-white/10 font-bold cursor-pointer">
                    {c.active ? 'Activa' : 'Inactiva'}
                  </button>
                  <button type="button" onClick={async () => { await api.deleteCategory(c.id); onRefresh(); }} className="p-1.5 rounded bg-rose-500/20 text-rose-300 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <form onSubmit={handleSaveCoupon} className="lg:col-span-5 p-4 rounded-2xl bg-black/30 border border-white/10 space-y-3">
            <h3 className="font-extrabold text-sm flex items-center gap-1.5"><Tag className="w-4 h-4" /> Crear Cupón</h3>
            <input type="text" required placeholder="Código (Ej: VERANO25)" value={coupForm.code} onChange={(e) => setCoupForm({ ...coupForm, code: e.target.value.toUpperCase() })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 uppercase" />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="opacity-70 block mb-1">Descuento (%)</label>
                <input type="number" min={1} max={90} value={coupForm.discount_percent} onChange={(e) => setCoupForm({ ...coupForm, discount_percent: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
              </div>
              <div>
                <label className="opacity-70 block mb-1">Compra mínima ($)</label>
                <input type="number" min={0} value={coupForm.min_purchase} onChange={(e) => setCoupForm({ ...coupForm, min_purchase: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer font-bold">
              <input type="checkbox" checked={coupForm.applies_to_all} onChange={(e) => setCoupForm({ ...coupForm, applies_to_all: e.target.checked })} />
              Aplica a todos los productos
            </label>

            {!coupForm.applies_to_all && (
              <div className="max-h-36 overflow-y-auto p-2 rounded-lg bg-black/40 border border-white/10 space-y-1">
                {products.map((p) => {
                  const checked = (coupForm.product_ids || []).includes(p.id);
                  return (
                    <label key={p.id} className="flex items-center gap-2 cursor-pointer py-0.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const next = checked
                            ? coupForm.product_ids.filter((id) => id !== p.id)
                            : [...(coupForm.product_ids || []), p.id];
                          setCoupForm({ ...coupForm, product_ids: next });
                        }}
                      />
                      <span className="truncate">{p.title}</span>
                    </label>
                  );
                })}
              </div>
            )}

            <button type="submit" className="w-full py-2.5 rounded-xl font-extrabold text-black cursor-pointer" style={{ backgroundColor: 'var(--color-primary)' }}>
              Guardar Cupón
            </button>
          </form>

          <div className="lg:col-span-7 space-y-2">
            {coupons.map((cp) => (
              <div key={cp.id} className="p-3 rounded-xl bg-black/30 border border-white/10 flex items-center justify-between">
                <div>
                  <p className="font-extrabold text-sm" style={{ color: 'var(--color-secondary)' }}>{cp.code} • {cp.discount_percent}% OFF</p>
                  <p className="opacity-70">Mínimo: {formatARS(cp.min_purchase)} • {cp.applies_to_all ? 'Toda la carta' : `${(cp.product_ids || []).length} productos`}</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={async () => { await api.saveCoupon({ id: cp.id, active: !cp.active }); onRefresh(); }} className="px-2.5 py-1 rounded bg-white/10 font-bold cursor-pointer">
                    {cp.active ? 'Activo' : 'Pausado'}
                  </button>
                  <button type="button" onClick={async () => { await api.deleteCoupon(cp.id); onRefresh(); }} className="p-1.5 rounded bg-rose-500/20 text-rose-300 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
