import React, { useState, useEffect } from 'react';
import {
  X,
  Package,
  Search,
  CheckCircle2,
  Clock,
  MapPin,
  LogIn,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import { Order, OrderTracking } from '../types';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { fetchUserOrders, trackOrderByTrackingNumber } from '../lib/firebaseService';
import { GraffitiCrown } from './GraffitiEmblems';
import { useModalBehavior } from '../hooks/useModalBehavior';

function toTrackingSummary(order: Order): OrderTracking {
  return {
    id: order.trackingNumber,
    orderId: order.id,
    trackingNumber: order.trackingNumber,
    status: order.status,
    estimatedDelivery: order.estimatedDelivery,
    createdAt: order.createdAt,
    totalMAD: order.totalMAD,
    paymentMethod: order.paymentMethod,
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    items: order.items.map((item) => ({
      name: item.product.name,
      arabicName: item.product.arabicName,
      quantity: item.quantity,
      priceMAD: item.product.priceMAD,
    })),
  };
}

function formatOrderDate(value: string, lang: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(lang === 'ar' ? 'ar-MA' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

interface OrdersTrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OrdersTrackingModal: React.FC<OrdersTrackingModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { user, login, logout } = useAuth();
  const { t, lang, dir } = useLanguage();
  const [activeTab, setActiveTab] = useState<'my-orders' | 'track'>('track');
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState<boolean>(false);

  // Single tracking input
  const [searchCode, setSearchCode] = useState<string>('');
  const [trackedOrder, setTrackedOrder] = useState<OrderTracking | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  // Load user orders when logged in
  useEffect(() => {
    if (user && isOpen) {
      setActiveTab('my-orders');
      setLoadingOrders(true);
      fetchUserOrders(user.uid)
        .then((orders) => {
          setUserOrders(orders);
        })
        .catch((err) => console.error(err))
        .finally(() => setLoadingOrders(false));
    } else if (!user) {
      setActiveTab('track');
    }
  }, [user, isOpen]);

  useModalBehavior(isOpen, onClose);

  if (!isOpen) return null;

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchCode.trim()) return;

    setIsSearching(true);
    setSearchError(null);
    setTrackedOrder(null);

    try {
      const order = await trackOrderByTrackingNumber(searchCode.trim());
      if (order) {
        setTrackedOrder(order);
      } else {
        setSearchError(lang === 'ar' ? 'لم يتم العثور على طلب برقم التتبع هذا.' : 'No order found with this tracking number.');
      }
    } catch (err) {
      setSearchError(lang === 'ar' ? 'خطأ في الاستعلام عن قاعدة البيانات. يرجى التحقق من رقم التتبع.' : 'Error querying database. Please verify your tracking number.');
    } finally {
      setIsSearching(false);
    }
  };

  const getStatusStepIndex = (status: Order['status']) => {
    switch (status) {
      case 'confirmed':
        return 0;
      case 'processing':
        return 1;
      case 'shipped':
        return 2;
      case 'delivered':
        return 3;
      default:
        return 0;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/90 backdrop-blur-md animate-fade-in pb-safe"
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-label={t('action.trackShipment')}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#121212] border border-[#262626] rounded-t-3xl sm:rounded-3xl p-4 sm:p-7 max-w-2xl w-full text-white shadow-2xl relative h-[92vh] sm:h-auto sm:max-h-[90vh] flex flex-col font-arabic">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-[#222] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#CCFF00] text-black flex items-center justify-center font-black shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black font-display uppercase tracking-tight text-white flex items-center gap-2">
                {t('action.trackShipment')} <GraffitiCrown size={16} />
              </h3>
              <span className="text-[11px] text-white/50">
                {lang === 'ar' ? 'تتبع الطلبات والشحنات في المغرب' : 'Morocco Dispatch Order Tracking'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#1E1E1E] hover:bg-[#282828] text-white/70 hover:text-white transition cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label={t('action.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center justify-between mt-3 mb-3 gap-2 shrink-0">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('track')}
              aria-pressed={activeTab === 'track'}
              className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition font-arabic min-h-[38px] ${
                activeTab === 'track'
                  ? 'bg-[#CCFF00] text-black shadow-md shadow-[#CCFF00]/20'
                  : 'bg-[#1A1A1A] text-white/70 hover:text-white'
              }`}
            >
              {lang === 'ar' ? 'تتبع مباشر' : 'Live Track'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('my-orders')}
              aria-pressed={activeTab === 'my-orders'}
              className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition font-arabic min-h-[38px] ${
                activeTab === 'my-orders'
                  ? 'bg-[#CCFF00] text-black shadow-md shadow-[#CCFF00]/20'
                  : 'bg-[#1A1A1A] text-white/70 hover:text-white'
              }`}
            >
              {t('action.myOrders')} ({userOrders.length})
            </button>
          </div>

          {user ? (
            <div className="flex items-center gap-2 text-xs">
              {user.photoURL && (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User'}
                  className="w-7 h-7 rounded-full border border-[#CCFF00]"
                />
              )}
              <span className="hidden sm:inline font-bold text-white/90">
                {user.displayName?.split(' ')[0]}
              </span>
              <button
                type="button"
                onClick={logout}
                className="p-1.5 bg-[#1E1E1E] hover:bg-[#2A2A2A] rounded-lg text-white/70 hover:text-red-400 transition cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
                title={t('action.signOut')}
                aria-label={t('action.signOut')}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={login}
              className="px-3 py-1.5 bg-[#1F1F1F] hover:bg-[#2C2C2C] border border-[#333] text-[#CCFF00] rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer min-h-[38px]"
            >
              <LogIn className="w-3.5 h-3.5" /> Google
            </button>
          )}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto pr-1 pl-1 space-y-4 text-xs">
          {activeTab === 'track' && (
            <div className="space-y-4">
              <form onSubmit={handleTrackSubmit} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-white/40 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <label htmlFor="tracking-code" className="sr-only">
                    {t('action.track')}
                  </label>
                  <input
                    id="tracking-code"
                    type="text"
                    required
                    dir="ltr"
                    placeholder={lang === 'ar' ? 'مثال: PHILO-CAS-8821' : 'e.g. PHILO-CAS-8821'}
                    value={searchCode}
                    onChange={(e) => setSearchCode(e.target.value)}
                    className="w-full ps-10 pe-4 py-3 bg-[#1A1A1A] border border-[#2E2E2E] rounded-xl text-white font-mono text-xs focus:outline-none focus:border-[#CCFF00] min-h-[44px]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  className="px-5 py-3 bg-[#CCFF00] hover:bg-[#B8E600] text-black font-black uppercase text-xs rounded-xl transition shadow-lg cursor-pointer min-h-[44px] touch-manipulation"
                >
                  {isSearching ? '...' : (lang === 'ar' ? 'تتبع' : 'Track')}
                </button>
              </form>

              {searchError && (
                <div role="alert" className="p-3 bg-red-950/40 border border-red-500/40 rounded-xl text-red-300 text-center">
                  {searchError}
                </div>
              )}

              {trackedOrder && (
                <div className="p-4 sm:p-5 bg-[#181818] border border-[#CCFF00]/40 rounded-2xl space-y-4 animate-fade-in">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#262626]">
                    <div>
                      <span className="text-[10px] text-white/40 uppercase block">
                        {t('checkout.trackingCode')}
                      </span>
                      <span className="text-sm font-black text-[#CCFF00] font-mono block" dir="ltr">
                        {trackedOrder.trackingNumber}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] px-2.5 py-1 rounded-full uppercase font-black bg-[#CCFF00] text-black font-kvant">
                        {lang === 'ar'
                          ? trackedOrder.status === 'confirmed'
                            ? 'تم التأكيد'
                            : trackedOrder.status === 'processing'
                              ? 'قيد التجهيز'
                              : trackedOrder.status === 'shipped'
                                ? 'في الطريق'
                                : trackedOrder.status === 'delivered'
                                  ? 'تم التسليم'
                                  : trackedOrder.status
                          : trackedOrder.status}
                      </span>
                      <span className="text-white/60 font-mono text-[11px]">
                        {trackedOrder.totalMAD} {t('currency.mad')} (COD)
                      </span>
                    </div>
                  </div>

                  {/* Status Progress Bar */}
                  <div className="py-2">
                    <div className="grid grid-cols-4 gap-1 text-center text-[9px] sm:text-[10px] font-bold uppercase mb-2">
                      <span className={getStatusStepIndex(trackedOrder.status) >= 0 ? 'text-[#CCFF00]' : 'text-white/30'}>
                        {lang === 'ar' ? '1. التأكيد' : '1. Confirmed'}
                      </span>
                      <span className={getStatusStepIndex(trackedOrder.status) >= 1 ? 'text-[#CCFF00]' : 'text-white/30'}>
                        {lang === 'ar' ? '2. التجهيز' : '2. Packaged'}
                      </span>
                      <span className={getStatusStepIndex(trackedOrder.status) >= 2 ? 'text-[#CCFF00]' : 'text-white/30'}>
                        {lang === 'ar' ? '3. التوصيل' : '3. Out'}
                      </span>
                      <span className={getStatusStepIndex(trackedOrder.status) >= 3 ? 'text-[#CCFF00]' : 'text-white/30'}>
                        {lang === 'ar' ? '4. التسليم' : '4. Delivered'}
                      </span>
                    </div>
                    <div className="w-full bg-[#262626] h-2 rounded-full overflow-hidden flex">
                      <div
                        className="bg-[#CCFF00] h-full transition-all duration-500"
                        style={{
                          width: `${(getStatusStepIndex(trackedOrder.status) + 1) * 25}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Public tracking details (no customer PII) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#121212] p-3 rounded-xl border border-[#242424]">
                    <div>
                      <span className="text-white/50 block text-[11px]">{t('checkout.timeline')}</span>
                      <span className="font-bold text-[#CCFF00]">
                        {trackedOrder.estimatedDelivery || '24-48 Hours'}
                      </span>
                    </div>
                    <div>
                      <span className="text-white/50 block text-[11px]">{lang === 'ar' ? 'تاريخ الطلب' : 'Order Date'}</span>
                      <span className="font-bold text-white">
                        {formatOrderDate(trackedOrder.createdAt, lang)}
                      </span>
                    </div>
                  </div>

                  {/* Items List */}
                  <div>
                    <span className="text-xs font-bold text-white/80 block mb-2">
                      {lang === 'ar' ? 'القطع في الشحنة' : 'Package Items'} ({trackedOrder.itemCount}):
                    </span>
                    <div className="space-y-2">
                      {trackedOrder.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-2.5 bg-[#1E1E1E] rounded-xl border border-[#2A2A2A]"
                        >
                          <div>
                            <span className="font-bold text-white block text-xs">
                              {lang === 'ar' && item.arabicName ? item.arabicName : item.name}
                            </span>
                            <span className="text-[11px] text-white/60">
                              {lang === 'ar' ? 'الكمية' : 'Qty'}: {item.quantity}
                            </span>
                          </div>
                          <span className="font-mono text-xs text-[#CCFF00]">
                            {item.priceMAD * item.quantity} {t('currency.mad')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'my-orders' && (
            <div className="space-y-3">
              {!user ? (
                <div className="text-center py-8 space-y-3 bg-[#181818] rounded-2xl border border-[#242424] p-5">
                  <Package className="w-10 h-10 text-[#CCFF00]/50 mx-auto" />
                  <h4 className="text-sm sm:text-base font-black uppercase text-white">
                    {lang === 'ar' ? 'سجل الدخول لعرض طلبياتك' : 'Sign in to view your orders'}
                  </h4>
                  <p className="text-xs text-white/60 max-w-sm mx-auto">
                    {lang === 'ar' ? 'اربط حساب Google لحفظ ومتابعة جميع مشترياتك في فيلوستوريا.' : 'Link your Google account to track all your PHILOSTORYA purchases.'}
                  </p>
                  <button
                    type="button"
                    onClick={login}
                    className="px-5 py-2.5 bg-[#CCFF00] hover:bg-[#B8E600] text-black font-black uppercase text-xs rounded-xl transition shadow-lg cursor-pointer inline-flex items-center gap-2 min-h-[40px]"
                  >
                    <LogIn className="w-4 h-4" /> {t('action.signInGoogle')}
                  </button>
                </div>
              ) : loadingOrders ? (
                <div className="text-center py-8 text-white/60">
                  {lang === 'ar' ? 'جاري تحميل طلبياتك...' : 'Loading your orders...'}
                </div>
              ) : userOrders.length === 0 ? (
                <div className="text-center py-8 space-y-2 bg-[#181818] rounded-2xl border border-[#242424]">
                  <Package className="w-10 h-10 text-white/30 mx-auto" />
                  <p className="text-sm font-bold text-white">
                    {lang === 'ar' ? 'لا توجد طلبيات بعد' : 'No orders placed yet.'}
                  </p>
                  <p className="text-xs text-white/50">
                    {lang === 'ar' ? 'ستظهر هنا جميع إصداراتك ومشترياتك القادمة.' : 'Your future drops and streetwear orders will appear here.'}
                  </p>
                </div>
              ) : (
                userOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3.5 sm:p-4 bg-[#181818] border border-[#262626] hover:border-[#CCFF00]/40 rounded-2xl transition space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-[#CCFF00]" dir="ltr">
                        {ord.trackingNumber}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-md uppercase font-black bg-[#242424] text-white">
                        {lang === 'ar'
                          ? ord.status === 'confirmed'
                            ? 'تم التأكيد'
                            : ord.status === 'processing'
                              ? 'قيد التجهيز'
                              : ord.status === 'shipped'
                                ? 'في الطريق'
                                : ord.status === 'delivered'
                                  ? 'تم التسليم'
                                  : ord.status
                          : ord.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-white/70">
                      <span>{formatOrderDate(ord.createdAt, lang)}</span>
                      <span className="font-black text-white">{ord.totalMAD} {t('currency.mad')}</span>
                    </div>
                    <div className="pt-2 border-t border-[#222] flex items-center justify-between text-[11px]">
                      <span className="text-white/50">
                        {ord.shippingDetails.city} • {ord.items.length} {t('product.pcs')}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchCode(ord.trackingNumber);
                          setTrackedOrder(toTrackingSummary(ord));
                          setActiveTab('track');
                        }}
                        className="text-[#CCFF00] hover:underline font-bold flex items-center gap-1 cursor-pointer min-h-[32px]"
                      >
                        {lang === 'ar' ? 'تتبع الحالة' : 'Track Status'} <ChevronRight className="w-3 h-3 rtl:rotate-180" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
