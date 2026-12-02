import React, { useState } from 'react';
import { X, LogOut, Shield, Lock, Palette, Store, BarChart2, Layers, ClipboardList, ArrowLeft } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { api, DAY_NAMES } from '../../services/api';
import AdminDashboard from './AdminDashboard';
import AdminOrders from './AdminOrders';
import CatalogAndCoupons from './CatalogAndCoupons';

const GOOGLE_FONTS = ['Inter', 'Poppins', 'Montserrat', 'Outfit', 'Playfair Display', 'Roboto'];

export default function AdminPanel({ standalonePage = false, onBackToMenu }) {
  const {
    isAdminOpen, setIsAdminOpen, adminUser, setAdminUser,
    branches, currentBranch, selectBranch, reloadBranchData,
    categories, products, coupons
  } = useStore();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState('dashboard'); // 'dashboard' | 'orders' | 'catalog' | 'settings'

  const [branchDraft, setBranchDraft] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  if (!standalonePage && !isAdminOpen) return null;

  const handleClose = () => {
    setIsAdminOpen(false);
    if (standalonePage && onBackToMenu) {
      onBackToMenu();
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const user = await api.loginAdmin(username, password);
      if (!user) {
        setLoginError('Usuario o contraseña incorrectos.');
        return;
      }
      setAdminUser(user);
      if (user.branch_id) {
        const target = branches.find((b) => b.id === user.branch_id);
        if (target) await selectBranch(target);
      }
    } catch {
      setLoginError('Error al iniciar sesión.');
    }
  };

  const openSettingsTab = () => {
    setBranchDraft(JSON.parse(JSON.stringify(currentBranch)));
    setTab('settings');
  };

  const handleSaveBranchSettings = async (e) => {
    e.preventDefault();
    await api.saveBranch(branchDraft);
    if (newPassword.trim().length >= 4 && adminUser?.id) {
      await api.updateAdminPassword(adminUser.id, newPassword.trim());
      setNewPassword('');
    }
    await reloadBranchData();
    setBranchDraft(null);
    setSavedNotice('¡Cambios guardados!');
    setTimeout(() => setSavedNotice(''), 2500);
  };

  const containerClass = standalonePage
    ? 'min-h-screen w-full p-3 md:p-6 flex flex-col'
    : 'fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 md:p-6';

  const shellClass = standalonePage
    ? 'w-full max-w-6xl mx-auto flex-1 rounded-2xl border border-white/15 flex flex-col overflow-hidden shadow-2xl'
    : 'w-full max-w-6xl h-[92vh] rounded-2xl border border-white/15 flex flex-col overflow-hidden shadow-2xl';

  return (
    <div className={containerClass}>
      <div className={shellClass} style={{ backgroundColor: 'var(--color-surface)' }}>
        <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-black/30">
          <div className="flex items-center gap-2.5">
            {standalonePage && onBackToMenu && (
              <button
                type="button"
                onClick={onBackToMenu}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Carta
              </button>
            )}
            <Shield className="w-5 h-5" style={{ color: 'var(--color-primary)' }} />
            <div>
              <h2 className="font-extrabold text-sm md:text-base">Panel Administrativo Multi-Sucursal</h2>
              {adminUser && (
                <p className="text-[11px] opacity-75">
                  Usuario: <strong>{adminUser.full_name}</strong> ({adminUser.role}) • Sucursal: <strong>{currentBranch?.name}</strong>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {adminUser && (
              <button
                type="button"
                onClick={() => { setAdminUser(null); setBranchDraft(null); }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Salir
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {!adminUser ? (
          <div className="flex-1 flex items-center justify-center p-4">
            <form onSubmit={handleLogin} className="w-full max-w-sm p-6 rounded-2xl bg-black/35 border border-white/10 space-y-4">
              <div className="text-center space-y-1">
                <Lock className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--color-primary)' }} />
                <h3 className="text-lg font-extrabold">Acceso Administrador</h3>
                <p className="text-xs opacity-65">Demo: <strong>admin</strong> / <strong>admin123</strong> o <strong>oeste</strong> / <strong>oeste123</strong></p>
              </div>
              <input type="text" required placeholder="Usuario" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm" />
              <input type="password" required placeholder="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm" />
              {loginError && <p className="text-xs text-rose-400 font-semibold">{loginError}</p>}
              <button type="submit" className="w-full py-3 rounded-xl font-extrabold text-sm text-black cursor-pointer" style={{ backgroundColor: 'var(--color-primary)' }}>
                Ingresar
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-5 py-2.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-black/15 text-xs">
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => { setBranchDraft(null); setTab('dashboard'); }} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold cursor-pointer ${tab === 'dashboard' ? 'text-black' : 'bg-white/5'}`} style={tab === 'dashboard' ? { backgroundColor: 'var(--color-primary)' } : {}}>
                  <BarChart2 className="w-4 h-4" /> Dashboard y QR
                </button>
                <button type="button" onClick={() => { setBranchDraft(null); setTab('orders'); }} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold cursor-pointer ${tab === 'orders' ? 'text-black' : 'bg-white/5'}`} style={tab === 'orders' ? { backgroundColor: 'var(--color-primary)' } : {}}>
                  <ClipboardList className="w-4 h-4" /> Pedidos
                </button>
                <button type="button" onClick={() => { setBranchDraft(null); setTab('catalog'); }} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold cursor-pointer ${tab === 'catalog' ? 'text-black' : 'bg-white/5'}`} style={tab === 'catalog' ? { backgroundColor: 'var(--color-primary)' } : {}}>
                  <Layers className="w-4 h-4" /> Carta y Cupones
                </button>
                <button type="button" onClick={openSettingsTab} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold cursor-pointer ${tab === 'settings' ? 'text-black' : 'bg-white/5'}`} style={tab === 'settings' ? { backgroundColor: 'var(--color-primary)' } : {}}>
                  <Palette className="w-4 h-4" /> Estilo, Sucursal y Datos
                </button>
              </div>

              {adminUser.role === 'super_admin' && branches.length > 0 && (
                <div className="flex items-center gap-2">
                  <Store className="w-4 h-4 opacity-70" />
                  <select
                    value={currentBranch?.id || ''}
                    onChange={async (e) => {
                      const b = branches.find((x) => x.id === e.target.value);
                      if (b) { await selectBranch(b); setBranchDraft(JSON.parse(JSON.stringify(b))); }
                    }}
                    className="bg-zinc-900 border border-white/15 rounded-lg px-2.5 py-1.5 font-semibold"
                  >
                    {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {tab === 'dashboard' && <AdminDashboard branch={currentBranch} products={products} />}
              {tab === 'orders' && <AdminOrders branch={currentBranch} />}
              {tab === 'catalog' && (
                <CatalogAndCoupons
                  branch={currentBranch}
                  categories={categories}
                  products={products}
                  coupons={coupons}
                  onRefresh={reloadBranchData}
                />
              )}
              {tab === 'settings' && branchDraft && (
                <form onSubmit={handleSaveBranchSettings} className="space-y-6 text-xs max-w-4xl">
                  {savedNotice && <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-300 font-bold">{savedNotice}</div>}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-black/30 border border-white/10">
                    <h3 className="md:col-span-2 font-extrabold text-sm">Datos del Local y Redes</h3>
                    <div>
                      <label className="opacity-70 block mb-1">Nombre del local</label>
                      <input type="text" required value={branchDraft.name} onChange={(e) => setBranchDraft({ ...branchDraft, name: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
                    </div>
                    <div>
                      <label className="opacity-70 block mb-1">Eslogan</label>
                      <input type="text" value={branchDraft.slogan || ''} onChange={(e) => setBranchDraft({ ...branchDraft, slogan: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
                    </div>
                    <div>
                      <label className="opacity-70 block mb-1">Dirección</label>
                      <input type="text" value={branchDraft.address || ''} onChange={(e) => setBranchDraft({ ...branchDraft, address: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
                    </div>
                    <div>
                      <label className="opacity-70 block mb-1">Link Cómo llegar (Google Maps)</label>
                      <input type="text" value={branchDraft.maps_url || ''} onChange={(e) => setBranchDraft({ ...branchDraft, maps_url: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
                    </div>
                    <div>
                      <label className="opacity-70 block mb-1">WhatsApp (con código país, ej: 54911...)</label>
                      <input type="text" value={branchDraft.whatsapp || ''} onChange={(e) => setBranchDraft({ ...branchDraft, whatsapp: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
                    </div>
                    <div>
                      <label className="opacity-70 block mb-1">Instagram URL</label>
                      <input type="text" value={branchDraft.instagram || ''} onChange={(e) => setBranchDraft({ ...branchDraft, instagram: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 p-4 rounded-2xl bg-black/30 border border-white/10">
                    <h3 className="col-span-full font-extrabold text-sm">Paleta de Colores y Tipografía</h3>
                    {[
                      { k: 'primary', l: 'Primario' },
                      { k: 'secondary', l: 'Secundario' },
                      { k: 'bg', l: 'Fondo' },
                      { k: 'surface', l: 'Tarjetas' },
                      { k: 'text', l: 'Texto' },
                    ].map((c) => (
                      <div key={c.k}>
                        <label className="opacity-70 block mb-1">{c.l}</label>
                        <input
                          type="color"
                          value={branchDraft.theme?.[c.k] || '#f97316'}
                          onChange={(e) => setBranchDraft({ ...branchDraft, theme: { ...branchDraft.theme, [c.k]: e.target.value } })}
                          className="w-full h-9 rounded cursor-pointer bg-transparent"
                        />
                      </div>
                    ))}
                    <div>
                      <label className="opacity-70 block mb-1">Fuente</label>
                      <select
                        value={branchDraft.theme?.font || 'Inter'}
                        onChange={(e) => setBranchDraft({ ...branchDraft, theme: { ...branchDraft.theme, font: e.target.value } })}
                        className="w-full h-9 px-2 rounded bg-zinc-900 border border-white/15"
                      >
                        {GOOGLE_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-black/30 border border-white/10 space-y-2">
                    <h3 className="font-extrabold text-sm">Horarios de Atención</h3>
                    {[1, 2, 3, 4, 5, 6, 0].map((idx) => {
                      const slot = branchDraft.schedule?.[String(idx)] || { open: '12:00', close: '23:59', closed: false };
                      return (
                        <div key={idx} className="grid grid-cols-4 gap-2 items-center py-1 border-b border-white/5">
                          <span className="font-bold">{DAY_NAMES.es[idx]}</span>
                          <input type="time" disabled={slot.closed} value={slot.open} onChange={(e) => setBranchDraft({ ...branchDraft, schedule: { ...branchDraft.schedule, [String(idx)]: { ...slot, open: e.target.value } } })} className="px-2 py-1 rounded bg-black/40 border border-white/15" />
                          <input type="time" disabled={slot.closed} value={slot.close} onChange={(e) => setBranchDraft({ ...branchDraft, schedule: { ...branchDraft.schedule, [String(idx)]: { ...slot, close: e.target.value } } })} className="px-2 py-1 rounded bg-black/40 border border-white/15" />
                          <label className="flex items-center gap-1.5 justify-end cursor-pointer">
                            <input type="checkbox" checked={!!slot.closed} onChange={(e) => setBranchDraft({ ...branchDraft, schedule: { ...branchDraft.schedule, [String(idx)]: { ...slot, closed: e.target.checked } } })} />
                            Cerrado
                          </label>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-black/30 border border-white/10">
                    <div className="space-y-2">
                      <h3 className="font-extrabold text-sm">Cobros y Mercado Pago</h3>
                      <input type="text" placeholder="Alias bancario" value={branchDraft.payment_config?.alias || ''} onChange={(e) => setBranchDraft({ ...branchDraft, payment_config: { ...branchDraft.payment_config, alias: e.target.value } })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
                      <input type="text" placeholder="Link de pago Mercado Pago" value={branchDraft.payment_config?.mp_link || ''} onChange={(e) => setBranchDraft({ ...branchDraft, payment_config: { ...branchDraft.payment_config, mp_link: e.target.value } })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
                      <input type="text" placeholder="URL Checkout Pro Mercado Pago" value={branchDraft.payment_config?.mp_checkout_url || ''} onChange={(e) => setBranchDraft({ ...branchDraft, payment_config: { ...branchDraft.payment_config, mp_checkout_url: e.target.value } })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-extrabold text-sm">Píxeles Marketing y Seguridad</h3>
                      <input type="text" placeholder="Meta Pixel ID" value={branchDraft.pixels?.meta_pixel_id || ''} onChange={(e) => setBranchDraft({ ...branchDraft, pixels: { ...branchDraft.pixels, meta_pixel_id: e.target.value } })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
                      <input type="text" placeholder="Google Tag ID (G-XXXX)" value={branchDraft.pixels?.google_tag_id || ''} onChange={(e) => setBranchDraft({ ...branchDraft, pixels: { ...branchDraft.pixels, google_tag_id: e.target.value } })} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
                      <input type="password" placeholder="Nueva contraseña admin (opcional)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15" />
                    </div>
                  </div>

                  <button type="submit" className="px-6 py-3 rounded-xl font-extrabold text-sm text-black cursor-pointer" style={{ backgroundColor: 'var(--color-primary)' }}>
                    Guardar Configuración
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
