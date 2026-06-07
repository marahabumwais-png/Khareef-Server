// Product Detail Page - /product/[id]
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Layout from '../../components/Layout';
import { ProductDetailSkeleton } from '../../components/Skeletons';
import { useLanguage } from '../../context/LanguageContext';
import { useCart } from '../../context/CartContext';
import { getProduct, getProducts } from '../../lib/api';
import ProductCard from '../../components/ProductCard';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { FiMinus, FiPlus, FiShoppingCart, FiArrowLeft, FiArrowRight } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';

export default function ProductDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  const { t, lang, isRTL } = useLanguage();
  const { addToCart, setIsCartOpen } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [relatedProducts, setRelatedProducts] = useState([]);

  const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '966500000000';
  const BackIcon = isRTL ? FiArrowRight : FiArrowLeft;

  useEffect(() => {
    if (!id) return;
    const fetch = async () => {
      try {
        setLoading(true);
        const res = await getProduct(id);
        const p = res.data.product;
        setProduct(p);
        if (p.colors?.length > 0) setSelectedColor(p.colors[0]);

        // Fetch related products
        if (p.category) {
          const related = await getProducts({ category: p.category, limit: 4 });
          setRelatedProducts(
            (related.data.products || []).filter(rp => rp.id !== id).slice(0, 4)
          );
        }
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [id]);

  const handleAddToCart = () => {
    if (!product) return;
    addToCart(product, selectedColor, quantity);
    toast.success(lang === 'ar' ? 'تمت الإضافة للسلة!' : 'Added to cart!');
    setIsCartOpen(true);
  };

  const handleWhatsApp = () => {
    const name = lang === 'ar' && product.nameAr ? product.nameAr : product.name;
    const msg = encodeURIComponent(
      `${t('whatsappMessage')}\n${name}\n${isRTL ? 'اللون:' : 'Color:'} ${selectedColor}\n${isRTL ? 'الكمية:' : 'Qty:'} ${quantity}\n${isRTL ? 'السعر:' : 'Price:'} ${(product.price * quantity).toFixed(2)} ${t('sar')}`
    );
    window.open(`https://wa.me/${WHATSAPP}?text=${msg}`, '_blank');
  };

  const displayName    = product && (lang === 'ar' && product.nameAr ? product.nameAr : product.name);
  const displayDesc    = product && (lang === 'ar' && product.descriptionAr ? product.descriptionAr : product.description);
  const categoryLabel  = product && t(product.category);

  if (loading) return <Layout><ProductDetailSkeleton /></Layout>;
  if (error || !product) return (
    <Layout>
      <div className="text-center py-20">
        <p className="text-red-500 mb-4">{t('error')}</p>
        <Link href="/" className="btn-primary">{t('backToHome')}</Link>
      </div>
    </Layout>
  );

  return (
    <Layout title={displayName} description={displayDesc}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-6 text-sm opacity-50" style={{ color: 'var(--color-text)' }}>
          <Link href="/" className="hover:opacity-100 transition-opacity">{t('home')}</Link>
          <span>/</span>
          <Link href={`/category/${product.category}`} className="hover:opacity-100 transition-opacity">
            {categoryLabel}
          </Link>
          <span>/</span>
          <span className="opacity-100 truncate max-w-[160px]">{displayName}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-16">
          {/* Image Gallery */}
          <div className="space-y-4">
            {/* Main Image */}
            <div
              className="relative aspect-square rounded-2xl overflow-hidden"
              style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)' }}
            >
              {product.images?.[selectedImage] ? (
                <img
                  src={product.images[selectedImage]}
                  alt={displayName}
                  className="w-full h-full object-cover transition-opacity duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center opacity-20">
                  <FiShoppingCart size={64} />
                </div>
              )}
            </div>

            {/* Thumbnails */}
            {product.images?.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(i)}
                    className={`relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 transition-all border-2 ${
                      selectedImage === i ? 'border-yellow-500 scale-105' : 'opacity-60 hover:opacity-100'
                    }`}
                    style={{ borderColor: selectedImage === i ? 'var(--color-gold)' : 'var(--color-border)' }}
                  >
                    <img src={img} alt={`${displayName} ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            {/* Category Badge */}
            <span
              className="badge text-xs font-semibold"
              style={{ background: 'rgba(201,168,76,0.1)', color: 'var(--color-gold)' }}
            >
              {categoryLabel}
            </span>

            {/* Name */}
            <h1 className="text-2xl md:text-3xl font-display font-bold leading-snug"
              style={{ color: 'var(--color-text)' }}>
              {displayName}
            </h1>

            {/* Price */}
            <div className="text-3xl font-bold" style={{ color: 'var(--color-gold)' }}>
              {product.price?.toFixed(2)}
              <span className="text-base font-normal ms-1 opacity-70">{t('sar')}</span>
            </div>

            {/* Description */}
            {displayDesc && (
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider mb-2 opacity-50"
                  style={{ color: 'var(--color-text)' }}>
                  {t('description')}
                </h3>
                <p className="text-sm leading-relaxed opacity-70" style={{ color: 'var(--color-text)' }}>
                  {displayDesc}
                </p>
              </div>
            )}

            {/* Colors */}
            {product.colors?.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider mb-3 opacity-50"
                  style={{ color: 'var(--color-text)' }}>
                  {t('colors')}
                  {selectedColor && <span className="ms-2 normal-case font-normal opacity-70">— {selectedColor}</span>}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      title={color}
                      className={`w-9 h-9 rounded-xl border-2 transition-all hover:scale-110 ${
                        selectedColor === color ? 'ring-2 ring-offset-1' : ''
                      }`}
                      style={{
                        background: color,
                        borderColor: selectedColor === color ? 'var(--color-gold)' : 'var(--color-border)',
                        ringColor: 'var(--color-gold)',
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider mb-3 opacity-50"
                style={{ color: 'var(--color-text)' }}>
                {t('quantity')}
              </h3>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="w-10 h-10 rounded-xl flex items-center justify-center transition-all hover:opacity-70"
                  style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
                >
                  <FiMinus size={16} />
                </button>
                <span className="text-xl font-semibold w-8 text-center" style={{ color: 'var(--color-text)' }}>
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(q => q + 1)}
                  className="w-10 h-10 rounded-xl flex items-center justify-center transition-all hover:opacity-70"
                  style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
                >
                  <FiPlus size={16} />
                </button>
                <span className="text-sm ms-2 opacity-50" style={{ color: 'var(--color-text)' }}>
                  {isRTL
                    ? `المجموع: ${(product.price * quantity).toFixed(2)} ${t('sar')}`
                    : `Total: ${(product.price * quantity).toFixed(2)} ${t('sar')}`
                  }
                </span>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button onClick={handleAddToCart} className="btn-primary flex-1 justify-center">
                <FiShoppingCart size={18} />
                {t('addToCart')}
              </button>
              <button
                onClick={handleWhatsApp}
                className="flex items-center justify-center gap-2 px-6 py-3 rounded-full font-semibold text-white transition-all hover:opacity-90"
                style={{ background: '#25D366' }}
              >
                <FaWhatsapp size={20} />
                {t('orderViaWhatsApp')}
              </button>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-16">
            <h2 className="text-2xl font-display font-bold mb-8" style={{ color: 'var(--color-text)' }}>
              {t('relatedProducts')}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </Layout>
  );
}
