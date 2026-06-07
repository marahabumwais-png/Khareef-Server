// Category Page - /category/[id]
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Layout from '../../components/Layout';
import ProductCard from '../../components/ProductCard';
import { ProductGridSkeleton } from '../../components/Skeletons';
import { useLanguage } from '../../context/LanguageContext';
import { getProducts } from '../../lib/api';
import Link from 'next/link';
import {
  GiCookingPot, GiPerfumeBottle, GiDiamondTrophy,
} from 'react-icons/gi';
import { MdOutlineCoffee, MdOutlineFaceRetouchingNatural } from 'react-icons/md';
import { FiArrowLeft, FiArrowRight } from 'react-icons/fi';

const CATEGORY_META = {
  cookware:  { icon: GiCookingPot, color: '#c9a84c', bg: 'rgba(201,168,76,0.1)' },
  perfumes:  { icon: GiPerfumeBottle, color: '#9b59b6', bg: 'rgba(155,89,182,0.1)' },
  trays:     { icon: GiDiamondTrophy, color: '#e67e22', bg: 'rgba(230,126,34,0.1)' },
  cups:      { icon: MdOutlineCoffee, color: '#2980b9', bg: 'rgba(41,128,185,0.1)' },
  cosmetics: { icon: MdOutlineFaceRetouchingNatural, color: '#e91e8c', bg: 'rgba(233,30,140,0.1)' },
};

// Sort options
const SORT_OPTIONS_EN = ['Default', 'Price: Low to High', 'Price: High to Low', 'Newest'];
const SORT_OPTIONS_AR = ['الافتراضي', 'السعر: من الأقل للأعلى', 'السعر: من الأعلى للأقل', 'الأحدث'];

export default function CategoryPage() {
  const router = useRouter();
  const { id } = router.query;
  const { t, lang, isRTL } = useLanguage();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortIdx, setSortIdx] = useState(0);

  const meta = CATEGORY_META[id] || CATEGORY_META.cookware;
  const Icon = meta.icon;
  const BackIcon = isRTL ? FiArrowRight : FiArrowLeft;

  useEffect(() => {
    if (!id) return;
    const fetch = async () => {
      try {
        setLoading(true);
        const res = await getProducts({ category: id });
        setProducts(res.data.products || []);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [id]);

  // Sort products
  const sorted = [...products].sort((a, b) => {
    if (sortIdx === 1) return a.price - b.price;
    if (sortIdx === 2) return b.price - a.price;
    return 0;
  });

  const categoryLabel = id ? t(id) : '';
  const sortOptions = isRTL ? SORT_OPTIONS_AR : SORT_OPTIONS_EN;

  return (
    <Layout title={categoryLabel} description={`${categoryLabel} - Khareef`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {/* Back link */}
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm opacity-60 hover:opacity-100 transition-opacity"
            style={{ color: 'var(--color-text)' }}
          >
            <BackIcon size={16} />
            {t('home')}
          </Link>
        </div>

        {/* Category Header */}
        <div className="flex items-center gap-4 mb-8">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0"
            style={{ background: meta.bg }}
          >
            <Icon size={28} style={{ color: meta.color }} />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-display font-bold" style={{ color: 'var(--color-text)' }}>
              {categoryLabel}
            </h1>
            {!loading && (
              <p className="text-sm opacity-50 mt-0.5" style={{ color: 'var(--color-text)' }}>
                {products.length} {isRTL ? 'منتج' : 'products'}
              </p>
            )}
          </div>

          {/* Sort */}
          <div className="ms-auto">
            <select
              value={sortIdx}
              onChange={(e) => setSortIdx(parseInt(e.target.value))}
              className="input-field text-sm py-2"
              style={{ minWidth: 160 }}
            >
              {sortOptions.map((opt, i) => (
                <option key={i} value={i}>{opt}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Products Grid */}
        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : error ? (
          <div className="text-center py-16">
            <p className="text-red-500 mb-4">{t('error')}: {error}</p>
            <button onClick={() => router.reload()} className="btn-primary">{t('retry')}</button>
          </div>
        ) : sorted.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-lg opacity-40 mb-4" style={{ color: 'var(--color-text)' }}>
              {t('noProducts')}
            </p>
            <Link href="/" className="btn-primary">{t('backToHome')}</Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {sorted.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
