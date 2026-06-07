// Homepage - Main landing page
import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import ProductCard from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/Skeletons';
import { useLanguage } from '../context/LanguageContext';
import { getProducts } from '../lib/api';
import Link from 'next/link';
import {
  GiCookingPot, GiPerfumeBottle, GiDiamondTrophy,
} from 'react-icons/gi';
import {
  MdOutlineCoffee, MdOutlineFaceRetouchingNatural,
  MdOutlineKitchen,
} from 'react-icons/md';
import { FiChevronRight, FiChevronLeft } from 'react-icons/fi';
import { useRouter } from 'next/router';

const CATEGORIES = [
  {
    id: 'cookware',
    icon: GiCookingPot,
    color: '#c9a84c',
    bg: 'rgba(201,168,76,0.1)',
    descKey: 'cookwareDesc',
    labelKey: 'cookware',
  },
  {
    id: 'perfumes',
    icon: GiPerfumeBottle,
    color: '#9b59b6',
    bg: 'rgba(155,89,182,0.1)',
    descKey: 'perfumesDesc',
    labelKey: 'perfumes',
  },
  {
    id: 'trays',
    icon: GiDiamondTrophy,
    color: '#e67e22',
    bg: 'rgba(230,126,34,0.1)',
    descKey: 'traysDesc',
    labelKey: 'trays',
  },
  {
    id: 'cups',
    icon: MdOutlineCoffee,
    color: '#2980b9',
    bg: 'rgba(41,128,185,0.1)',
    descKey: 'cupsDesc',
    labelKey: 'cups',
  },
  {
    id: 'cosmetics',
    icon: MdOutlineFaceRetouchingNatural,
    color: '#e91e8c',
    bg: 'rgba(233,30,140,0.1)',
    descKey: 'cosmeticsDesc',
    labelKey: 'cosmetics',
  },
];

export default function HomePage() {
  const { t, isRTL } = useLanguage();
  const router = useRouter();
  const { search } = router.query;

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const params = {};
        if (search) params.search = search;
        const res = await getProducts(params);
        setProducts(res.data.products || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [search]);

  const ChevronIcon = isRTL ? FiChevronLeft : FiChevronRight;

  return (
    <Layout>
      {/* Hero Section */}
      {!search && (
        <section className="relative overflow-hidden">
          {/* Background */}
          <div
            className="absolute inset-0 -z-10"
            style={{
              background: 'linear-gradient(135deg, rgba(201,168,76,0.08) 0%, rgba(85,133,82,0.06) 100%)',
            }}
          />
          {/* Decorative circles */}
          <div className="absolute top-10 end-10 w-64 h-64 rounded-full opacity-10 -z-10"
            style={{ background: 'radial-gradient(circle, var(--color-gold), transparent)' }} />
          <div className="absolute bottom-0 start-0 w-48 h-48 rounded-full opacity-5 -z-10"
            style={{ background: 'radial-gradient(circle, var(--color-sage-500,#558552), transparent)' }} />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
            <div className="text-center max-w-2xl mx-auto">
              <div
                className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold mb-6 tracking-wider uppercase"
                style={{ background: 'rgba(201,168,76,0.12)', color: 'var(--color-gold)' }}
              >
                {isRTL ? '✨ مرحباً بك في خريف' : '✨ Welcome to Khareef'}
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold mb-4 leading-tight"
                style={{ color: 'var(--color-text)' }}>
                {isRTL ? (
                  <>خريف للأدوات المنزلية<br /><span style={{ color: 'var(--color-gold)' }}>والكوزمتكس</span></>
                ) : (
                  <>Khareef <span style={{ color: 'var(--color-gold)' }}>Home &</span><br />Cosmetics</>
                )}
              </h1>
              <p className="text-base md:text-lg opacity-60 mb-8" style={{ color: 'var(--color-text)' }}>
                {t('brandSubtitle')}
              </p>
              <div className="flex flex-wrap gap-3 justify-center">
                <Link href="/category/cookware" className="btn-primary">
                  {t('shopNow')}
                </Link>
                <Link href="#categories" className="btn-secondary">
                  {t('allCategories')}
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {/* Search Results Header */}
        {search && (
          <div className="mb-8 mt-4">
            <h2 className="text-xl font-display font-semibold" style={{ color: 'var(--color-text)' }}>
              {isRTL ? `نتائج البحث عن: "${search}"` : `Search results for: "${search}"`}
            </h2>
            <p className="text-sm opacity-50 mt-1" style={{ color: 'var(--color-text)' }}>
              {products.length} {isRTL ? 'منتج' : 'products found'}
            </p>
          </div>
        )}

        {/* Categories Section */}
        {!search && (
          <section id="categories" className="mb-16 scroll-mt-24">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl md:text-3xl font-display font-bold" style={{ color: 'var(--color-text)' }}>
                {t('categories')}
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.id}
                    href={`/category/${cat.id}`}
                    className="group flex flex-col items-center gap-3 p-5 rounded-2xl text-center transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
                    style={{
                      background: 'var(--color-bg-card)',
                      border: '1px solid var(--color-border)',
                    }}
                  >
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center transition-all group-hover:scale-110"
                      style={{ background: cat.bg }}
                    >
                      <Icon size={28} style={{ color: cat.color }} />
                    </div>
                    <div>
                      <p className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>
                        {t(cat.labelKey)}
                      </p>
                      <p className="text-xs mt-0.5 opacity-50 leading-snug hidden sm:block"
                        style={{ color: 'var(--color-text)' }}>
                        {t(cat.descKey)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Products Section */}
        <section>
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl md:text-3xl font-display font-bold" style={{ color: 'var(--color-text)' }}>
              {search ? t('products') : t('featuredProducts')}
            </h2>
          </div>

          {loading ? (
            <ProductGridSkeleton count={8} />
          ) : error ? (
            <div className="text-center py-16">
              <p className="text-red-500 mb-4">{t('error')}</p>
              <button onClick={() => window.location.reload()} className="btn-primary">
                {t('retry')}
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20 opacity-40">
              <p className="text-lg font-medium" style={{ color: 'var(--color-text)' }}>
                {t('noProducts')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
