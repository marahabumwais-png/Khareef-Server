// Footer Component
import Link from 'next/link';
import { useLanguage } from '../context/LanguageContext';
import { FiInstagram, FiTwitter, FiFacebook } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';

export default function Footer() {
  const { t, isRTL } = useLanguage();
  const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '966500000000';

  const categories = [
    { href: '/category/cookware', label: t('cookware') },
    { href: '/category/perfumes', label: t('perfumes') },
    { href: '/category/trays', label: t('trays') },
    { href: '/category/cups', label: t('cups') },
    { href: '/category/cosmetics', label: t('cosmetics') },
  ];

  return (
    <footer
      className="mt-16 border-t"
      style={{ background: 'var(--color-bg-card)', borderColor: 'var(--color-border)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Brand */}
          <div>
            <div className="mb-3">
              <span className="text-2xl font-display font-bold" style={{ color: 'var(--color-gold)' }}>
                {isRTL ? 'خريف' : 'Khareef'}
              </span>
              <p className="text-sm mt-0.5 opacity-60" style={{ color: 'var(--color-text)' }}>
                {t('brandTagline')}
              </p>
            </div>
            <p className="text-sm leading-relaxed opacity-60 mb-4" style={{ color: 'var(--color-text)' }}>
              {t('brandSubtitle')}
            </p>
            {/* Social Icons */}
            <div className="flex gap-3">
              {[
                { icon: FaWhatsapp, href: `https://wa.me/${WHATSAPP}`, color: '#25D366' },
                { icon: FiInstagram, href: '#', color: '#E1306C' },
                { icon: FiFacebook, href: '#', color: '#1877F2' },
              ].map(({ icon: Icon, href, color }, i) => (
                <a
                  key={i}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-xl flex items-center justify-center transition-all hover:opacity-80 hover:scale-110"
                  style={{ background: `${color}18`, color }}
                >
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div>
            <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider opacity-50"
              style={{ color: 'var(--color-text)' }}>
              {t('categories')}
            </h4>
            <ul className="space-y-2">
              {categories.map((cat) => (
                <li key={cat.href}>
                  <Link
                    href={cat.href}
                    className="text-sm transition-all hover:opacity-100 opacity-60"
                    style={{ color: 'var(--color-text)' }}
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* WhatsApp CTA */}
          <div>
            <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider opacity-50"
              style={{ color: 'var(--color-text)' }}>
              {t('orderViaWhatsApp')}
            </h4>
            <p className="text-sm opacity-60 mb-4" style={{ color: 'var(--color-text)' }}>
              {isRTL
                ? 'تواصل معنا مباشرة عبر واتساب لأي استفسار أو طلب'
                : 'Contact us directly on WhatsApp for any inquiry or order'}
            </p>
            <a
              href={`https://wa.me/${WHATSAPP}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-white transition-all hover:opacity-90"
              style={{ background: '#25D366' }}
            >
              <FaWhatsapp size={18} />
              WhatsApp
            </a>
          </div>
        </div>

        {/* Bottom bar */}
        <div
          className="mt-10 pt-6 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-xs opacity-40"
          style={{ borderColor: 'var(--color-border)', color: 'var(--color-text)' }}
        >
          <span>© {new Date().getFullYear()} Khareef خريف. All rights reserved.</span>
          <span>Made with ❤️ for quality living</span>
        </div>
      </div>
    </footer>
  );
}
