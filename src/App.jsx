import React, { useEffect, useMemo, useState } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import Header from './components/Header';
import FiltersBar from './components/FiltersBar';
import ProductSection from './components/ProductSection';
import ProductModal from './components/ProductModal';
import CartDrawer from './components/CartDrawer';
import FloatingCartButton from './components/FloatingCartButton';
import { MainFooter, GlobalStickyFooter } from './components/Footers';
import AdminPanel from './components/admin/AdminPanel';
function isAdminRoute() { const path = window.location.pathname.replace(/\/+$/, '') || '/'; const params = new URLSearchParams(window.location.search); return path === '/admin' || params.get('view') === 'admin'; }
function MenuAppContent() {
  const { products, loading, setIsAdminOpen } = useStore();
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState([]);
  const [modalData, setModalData] = useState(null);
  const [onAdminPage, setOnAdminPage] = useState(isAdminRoute);
  useEffect(() => { const onPop = () => { const a = isAdminRoute(); setOnAdminPage(a); setIsAdminOpen(a); }; onPop(); window.addEventListener('popstate', onPop); return () => window.removeEventListener('popstate', onPop); }, [setIsAdminOpen]);
  const navigateToMenu = () => { window.history.pushState({}, '', '/'); setOnAdminPage(false); setIsAdminOpen(false); };
  const filteredProducts = useMemo(() => { const q = searchQuery.trim().toLowerCase(); return products.filter((p) => {
      if (p.active === false) return false; if (selectedCategory !== 'ALL' && p.category_id !== selectedCategory) return false; if (q) { const hay = ((p.title || '') + ' ' + (p.description || '')).toLowerCase(); if (!hay.includes(q)) return false; } for (const f of activeFilters) { if (f === 'OFFER') { if (Number(p.discount_percent || 0) <= 0) return false; } else { const tags = Array.isArray(p.nutrition_tags) ? p.nutrition_tags : []; if (!tags.includes(f)) return false; } } return true; }); }, [products, selectedCategory, searchQuery, activeFilters]);
  if (loading) return <div className='min-h-screen flex items-center justify-center'><div className='animate-spin rounded-full h-10 w-10 border-4 border-t-transparent' style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} /></div>;
  if (onAdminPage) return <div className='min-h-screen flex flex-col'><AdminPanel standalonePage onBackToMenu={navigateToMenu} /></div>;
  return (<div className='min-h-screen flex flex-col'><Header /><FiltersBar selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory} searchQuery={searchQuery} setSearchQuery={setSearchQuery} activeFilters={activeFilters} setActiveFilters={setActiveFilters} /><div className='flex-1'><ProductSection filteredProducts={filteredProducts} selectedCategory={selectedCategory} searchQuery={searchQuery} activeFilters={activeFilters} onOpenModal={setModalData} /></div><MainFooter /><GlobalStickyFooter /><FloatingCartButton /><ProductModal modalData={modalData} onClose={() => setModalData(null)} /><CartDrawer /><AdminPanel /></div>);
}
export default function App() { return (<StoreProvider><MenuAppContent /></StoreProvider>); }