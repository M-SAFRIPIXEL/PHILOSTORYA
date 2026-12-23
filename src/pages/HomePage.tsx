import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { Navbar } from '../components/Navbar';
import { Hero } from '../components/Hero';
import { CategoriesSection } from '../components/CategoriesSection';
import { FeaturedProducts } from '../components/FeaturedProducts';
import { CollectionsEditorial } from '../components/CollectionsEditorial';
import { WhyChooseUs } from '../components/WhyChooseUs';
import { ReviewsSection } from '../components/ReviewsSection';
import { InstagramCommunity } from '../components/InstagramCommunity';
import { Newsletter } from '../components/Newsletter';
import { Footer } from '../components/Footer';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { CartDrawer } from '../components/CartDrawer';
import { WishlistDrawer } from '../components/WishlistDrawer';
import { QuickSearchModal } from '../components/QuickSearchModal';
import { CheckoutModal } from '../components/CheckoutModal';
import { OrdersTrackingModal } from '../components/OrdersTrackingModal';
import { MobileBottomNav } from '../components/MobileBottomNav';
import { Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Order, Collection, Category } from '../types';

export const HomePage: React.FC = () => {
  const {
    products,
    selectedProduct,
    setSelectedProduct,
    cart,
    wishlistIds,
    isCartOpen,
    setIsCartOpen,
    isWishlistOpen,
    setIsWishlistOpen,
    isSearchOpen,
    setIsSearchOpen,
    isCheckoutOpen,
    setIsCheckoutOpen,
    isOrdersOpen,
    setIsOrdersOpen,
    handleAddToCart,
    handleUpdateCartQuantity,
    handleRemoveFromCart,
    handleClearCart,
    handleToggleWishlist,
    handleApplyPromo,
    toastMessage,
    cartCount,
    cartTotalMAD,
    wishlistProducts,
    promoCode,
    discountPercentage,
  } = useCart();

  const navigate = useNavigate();
  const { t } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const handleNavigateSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scrollToShop = () => {
    window.requestAnimationFrame(() => {
      document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleSelectCategory = (categoryKey: Category['categoryKey'] | string) => {
    setSelectedCategory(categoryKey);
    scrollToShop();
  };

  const handleViewAllProducts = () => {
    setSelectedCategory('all');
    scrollToShop();
  };

  const handleExploreCollection = (col: Collection) => {
    const activeProduct = products.find((p) => col.productIds.includes(p.id) && p.inStock);
    if (activeProduct) {
      handleSelectCategory(activeProduct.category);
    } else {
      handleNavigateSection('collections');
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white flex flex-col font-sans selection:bg-[#CCFF00] selection:text-black">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2.5 focus:bg-[#CCFF00] focus:text-black focus:font-black focus:rounded-xl focus:shadow-2xl"
      >
        {t('a11y.skip')}
      </a>

      {/* Toast Notification Popup */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 xl:bottom-6 start-4 end-4 sm:end-6 sm:start-auto z-50 max-w-[calc(100vw-2rem)] bg-[#161616] text-white px-4 sm:px-5 py-3 rounded-2xl shadow-2xl border border-[#CCFF00]/40 flex items-center gap-3 animate-fade-in text-xs sm:text-sm font-bold font-arabic"
        >
          <div className="w-6 h-6 rounded-full bg-[#CCFF00] text-black flex items-center justify-center font-black shrink-0">
            <Check className="w-3.5 h-3.5" />
          </div>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Top Header */}
      <Navbar
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenOrders={() => setIsOrdersOpen(true)}
        onOpenAdmin={() => navigate('/admin')}
        cartCount={cartCount}
        cartTotalMAD={cartTotalMAD}
        wishlistCount={wishlistIds.length}
        onNavigateSection={handleNavigateSection}
      />

      <main id="main-content" className="flex-1 pb-24 xl:pb-0">
        <Hero
          onShopNow={() => handleNavigateSection('shop')}
          onDiscoverCollection={() => handleNavigateSection('collections')}
        />
        <CategoriesSection
          products={products}
          onSelectCategory={handleSelectCategory}
          onViewAll={handleViewAllProducts}
        />
        <FeaturedProducts
          products={products}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          onSelectProduct={(p) => setSelectedProduct(p)}
          onAddToCart={(p, sz, clr) => handleAddToCart(p, sz, clr, 1)}
          wishlistIds={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
        />
        <CollectionsEditorial products={products} onExploreCollection={handleExploreCollection} />
        <WhyChooseUs />
        <ReviewsSection />
        <InstagramCommunity />
        <Newsletter />
      </main>

      <Footer
        onNavigateSection={handleNavigateSection}
        onOpenAdmin={() => navigate('/admin')}
      />

      {/* Mobile Bottom Floating Navigation Bar */}
      <MobileBottomNav
        onNavigateHome={() => handleNavigateSection('hero')}
        onNavigateShop={() => handleNavigateSection('shop')}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        cartCount={cartCount}
        cartTotalMAD={cartTotalMAD}
        wishlistCount={wishlistIds.length}
      />

      {/* Modals & Drawers */}
      <ProductDetailModal
        product={selectedProduct}
        products={products}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(prod, sz, clr, qty) => handleAddToCart(prod, sz, clr, qty)}
        isWishlisted={selectedProduct ? wishlistIds.includes(selectedProduct.id) : false}
        onToggleWishlist={handleToggleWishlist}
        onSelectProduct={(p) => setSelectedProduct(p)}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveFromCart}
        onProceedToCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
        appliedPromo={promoCode}
        onApplyPromo={handleApplyPromo}
        discountPercentage={discountPercentage}
      />

      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        wishlist={wishlistProducts}
        onRemoveFromWishlist={handleToggleWishlist}
        onSelectProduct={(p) => setSelectedProduct(p)}
        onAddToCart={(p) => handleAddToCart(p)}
      />

      <QuickSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        products={products}
        onSelectProduct={(p) => setSelectedProduct(p)}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        items={cart}
        discountPercentage={discountPercentage}
        promoCode={promoCode}
        onOrderPlaced={(order: Order) => {
          console.log('Order placed in Firebase:', order);
        }}
        onClearCart={handleClearCart}
      />

      <OrdersTrackingModal
        isOpen={isOrdersOpen}
        onClose={() => setIsOrdersOpen(false)}
      />
    </div>
  );
};
