import React, { useMemo, useState } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import Header from './components/Header';
import FiltersBar from './components/FiltersBar';
import ProductSection from './components/ProductSection';
import ProductModal from './components/ProductModal';
import CartDrawer from './components/CartDrawer';
import { MainFooter, GlobalStickyFooter } from './components/Footers';
import AdminPanel from './components/admin/AdminPanel';

function MenuAppContent() {
  const { products, loading } = useStore();
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState([]);
  const [modalData, setModalData] = useState(null);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'ALL' && p.category_id !== selectedCategory) return false;
      if (q) {
        const hay = `${p.title || ''} ${p.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      for (const f of activeFilters) {
        if (f === 'OFFER') {
          if (Number(p.discount_percent || 0) <= 0) return false;
        } else {
          const tags = Array.isArray(p.nutrition_tags) ? p.nutrition_tags : [];
          if (!tags.includes(f)) return false;
        }
      }
      return true;
    });
  }, [products, selectedCategory, searchQuery, activeFilters]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-t-transparent" style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <FiltersBar
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        activeFilters={activeFilters}
        setActiveFilters={setActiveFilters}
      />
      <div className="flex-1">
        <ProductSection
          filteredProducts={filteredProducts}
          selectedCategory={selectedCategory}
          searchQuery={searchQuery}
          activeFilters={activeFilters}
          onOpenModal={setModalData}
        />
      </div>
      <MainFooter />
      <GlobalStickyFooter />
      <ProductModal modalData={modalData} onClose={() => setModalData(null)} />
      <CartDrawer />
      <AdminPanel />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <MenuAppContent />
    </StoreProvider>
  );
}
