import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, buildWhatsAppMessage } from '../services/api';
import { translations } from '../i18n/translations';

const StoreContext = createContext();

export function StoreProvider({ children }) {
  const [branches, setBranches] = useState([]);
  const [currentBranch, setCurrentBranch] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState('es');
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [adminUser, setAdminUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('oestack_admin') || 'null'); } catch { return null; }
  });
  const [pendingWaRedirect, setPendingWaRedirect] = useState(null);

  const t = translations[lang] || translations.es;

  useEffect(() => { initApp(); }, []);

  async function initApp() {
    setLoading(true);
    try {
      const list = await api.getBranches(false);
      setBranches(list);
      const savedId = localStorage.getItem('oestack_branch_id');
      const selected = list.find((b) => b.id === savedId) || list[0] || null;
      if (selected) await selectBranch(selected, list);
    } catch (err) {
      console.error('Error cargando sucursales:', err);
    } finally {
      setLoading(false);
    }
  }

  async function selectBranch(branch, branchList = branches) {
    setCurrentBranch(branch);
    localStorage.setItem('oestack_branch_id', branch.id);
    applyTheme(branch.theme);
    injectPixels(branch.pixels);
    const catalog = await api.getBranchCatalog(branch.id, false);
    setCategories(catalog.categories);
    setProducts(catalog.products);
    setCoupons(catalog.coupons);
    api.trackEvent(branch.id, 'page_view');

    const params = new URLSearchParams(window.location.search);
    const mpStatus = params.get('mp_status');
    const orderId = params.get('order_id');
    if (mpStatus === 'approved' && orderId) {
      try {
        const order = await api.getOrderById(orderId);
        if (order && order.payment_status !== 'paid') {
          await api.confirmOrderPaidAndMetrics(order, catalog.products);
          const targetBranch = branchList.find((b) => b.id === order.branch_id) || branch;
          const waText = buildWhatsAppMessage(targetBranch, order, translations.es);
          const waUrl = `https://wa.me/${targetBranch.whatsapp}?text=${waText}`;
          setPendingWaRedirect(waUrl);
          window.open(waUrl, '_blank');
        }
      } catch (e) {
        console.error('Error retorno MP:', e);
      } finally {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }

  async function reloadBranchData() {
    const list = await api.getBranches(false);
    setBranches(list);
    if (currentBranch) {
      const fresh = list.find((b) => b.id === currentBranch.id) || list[0];
      if (fresh) {
        setCurrentBranch(fresh);
        applyTheme(fresh.theme);
        const catalog = await api.getBranchCatalog(fresh.id, false);
        setCategories(catalog.categories);
        setProducts(catalog.products);
        setCoupons(catalog.coupons);
      }
    }
  }

  function applyTheme(theme = {}) {
    const root = document.documentElement;
    root.style.setProperty('--color-primary', theme.primary || '#f97316');
    root.style.setProperty('--color-secondary', theme.secondary || '#fbbf24');
    root.style.setProperty('--color-bg', theme.bg || '#09090b');
    root.style.setProperty('--color-surface', theme.surface || '#18181b');
    root.style.setProperty('--color-text', theme.text || '#fafafa');
    if (theme.font) {
      root.style.setProperty('--font-main', `'${theme.font}', system-ui, sans-serif`);
      let link = document.getElementById('dynamic-google-font');
      if (!link) {
        link = document.createElement('link');
        link.id = 'dynamic-google-font';
        link.rel = 'stylesheet';
        document.head.appendChild(link);
      }
      link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(theme.font)}:wght@400;600;700;800&display=swap`;
    }
  }

  function injectPixels(pixels = {}) {
    if (pixels?.meta_pixel_id && !window._metaPixelLoaded) window._metaPixelLoaded = true;
    if (pixels?.google_tag_id && !window._googleTagLoaded) window._googleTagLoaded = true;
  }

  function addToCart(item) {
    const key = `${item.productId}_${item.variant?.name || 'base'}_${(item.extras || []).map((e) => e.name).sort().join('|')}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + (item.qty || 1) } : i));
      return [...prev, { ...item, key, qty: item.qty || 1 }];
    });
    if (currentBranch) api.trackEvent(currentBranch.id, 'add_to_cart', item.productId);
  }

  function updateQty(key, delta) {
    setCart((prev) => prev.map((i) => (i.key === key ? { ...i, qty: i.qty + delta } : i)).filter((i) => i.qty > 0));
  }

  function clearCart() { setCart([]); }

  function saveAdminSession(user) {
    setAdminUser(user);
    if (user) localStorage.setItem('oestack_admin', JSON.stringify(user));
    else localStorage.removeItem('oestack_admin');
  }

  const cartCount = cart.reduce((acc, i) => acc + i.qty, 0);
  const cartSubtotal = cart.reduce((acc, i) => acc + i.unitPrice * i.qty, 0);

  return (
    <StoreContext.Provider value={{
      branches, currentBranch, selectBranch, reloadBranchData, categories, products, coupons,
      loading, lang, setLang, t, cart, addToCart, updateQty, clearCart, cartCount, cartSubtotal,
      isCartOpen, setIsCartOpen, isAdminOpen, setIsAdminOpen, adminUser, setAdminUser: saveAdminSession,
      pendingWaRedirect, setPendingWaRedirect,
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);
