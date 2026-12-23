import React, { useState } from 'react';
import { Mail, Check, ArrowRight } from 'lucide-react';
import { GraffitiCrown } from './GraffitiEmblems';
import { subscribeToNewsletter } from '../lib/firebaseService';
import { useLanguage } from '../context/LanguageContext';

export const Newsletter: React.FC = () => {
  const { lang, dir, t } = useLanguage();
  const [email, setEmail] = useState<string>('');
  const [isSubscribed, setIsSubscribed] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) return;
    setLoading(true);
    try {
      await subscribeToNewsletter(email);
      setIsSubscribed(true);
    } catch (err) {
      console.error('Newsletter error:', err);
      setError(t('newsletter.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="newsletter" className="py-16 sm:py-20 bg-[#0A0A0A] border-t border-[#1C1C1C]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className="bg-[#121212] border border-[#262626] text-white rounded-3xl p-8 sm:p-12 shadow-2xl relative overflow-hidden"
          dir={dir}
        >
          {/* Background Decorative Neon Glow */}
          <div className="absolute top-0 right-0 w-72 h-72 bg-[#CCFF00]/5 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-[#CCFF00]/5 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 text-center max-w-2xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1C1C1C] border border-[#2E2E2E] text-[#CCFF00] text-xs font-black uppercase tracking-wider font-kvant">
              <GraffitiCrown size={16} /> {t('newsletter.badge')}
            </div>

            <h2 className="text-3xl sm:text-4xl font-black font-display tracking-tight text-white uppercase">
              {t('newsletter.title')}
            </h2>

            <p className="text-xs sm:text-sm text-white/70 max-w-lg mx-auto">
              {t('newsletter.desc')}
            </p>

            {isSubscribed ? (
              <div
                role="status"
                aria-live="polite"
                className="p-4 bg-[#181818] rounded-2xl border border-[#CCFF00]/40 text-center animate-fade-in max-w-md mx-auto"
              >
                <div className="flex items-center justify-center gap-2 font-black text-sm text-[#CCFF00] font-kvant">
                  <Check className="w-5 h-5 shrink-0" /> {t('newsletter.successTitle')}
                </div>
                <p className="text-xs text-white/80 mt-1 font-arabic">
                  {t('newsletter.successDesc')}{' '}
                  <strong className="text-[#CCFF00] underline font-mono" dir="ltr">MOROCCO10</strong>{' '}
                  {t('newsletter.successDescEnd')}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto pt-2">
                <div className="relative flex-1">
                  <Mail className="w-4 h-4 text-white/40 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <label htmlFor="newsletter-email" className="sr-only">
                    {t('newsletter.placeholder')}
                  </label>
                  <input
                    id="newsletter-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder={t('newsletter.placeholder')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full ps-10 pe-4 py-3.5 bg-[#181818] text-white border border-[#2C2C2C] rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus:border-[#CCFF00] placeholder:text-white/35 text-start"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3.5 bg-[#CCFF00] hover:bg-[#B8E600] disabled:opacity-75 text-black font-black uppercase text-xs sm:text-sm rounded-xl transition shadow-lg flex items-center justify-center gap-1.5 cursor-pointer font-kvant min-h-[48px]"
                >
                  <span>{loading ? '...' : t('newsletter.cta')}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </form>
            )}

            {error && (
              <p
                role="alert"
                className="text-xs text-red-300 bg-red-950/40 border border-red-500/40 rounded-xl px-3 py-2 max-w-md mx-auto"
              >
                {error}
              </p>
            )}

            <span className="block text-[11px] text-white/40 pt-1">
              {t('newsletter.note')}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
