// Admin Dashboard - /admin-dashboard
import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import withAdminAuth from '../components/withAdminAuth';
import {
  getAdminProducts, createProduct, updateProduct, deleteProduct,
  getOrders, updateOrderStatus,
  getCategories, createCategory, updateCategory, deleteCategory,
} from '../lib/api';
import { storage } from '../lib/firebase';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import Cookies from 'js-cookie';
import { useRouter } from 'next/router';
import toast from 'react-hot-toast';
import { Toaster } from 'react-hot-toast';
import {
  FiPackage, FiShoppingBag, FiPlus, FiEdit2, FiTrash2,
  FiX, FiUpload, FiLogOut, FiGrid, FiList, FiTag,
} from 'react-icons/fi';
import { TableSkeleton } from '../components/Skeletons';

const STATUS_COLORS = {
  pending:   { bg: 'rgba(245,158,11,0.1)',  color: '#d97706' },
  confirmed: { bg: 'rgba(59,130,246,0.1)',  color: '#3b82f6' },
  shipped:   { bg: 'rgba(139,92,246,0.1)',  color: '#8b5cf6' },
  delivered: { bg: 'rgba(34,197,94,0.1)',   color: '#22c55e' },
  cancelled: { bg: 'rgba(239,68,68,0.1)',   color: '#ef4444' },
};

const EMPTY_PRODUCT_FORM = {
  name: '', nameAr: '', category: '', price: '',
  description: '', descriptionAr: '', colors: '', quantity: '',
  images: [],
};

const EMPTY_CAT_FORM = { name: '', nameAr: '', color: '#c9a84c' };

function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState('overview');

  // Data
  const [products, setProducts]   = useState([]);
  const [orders, setOrders]       = useState([]);
  const [categories, setCategories] = useState([]);

  // Loading
  const [loadingProducts,   setLoadingProducts]   = useState(true);
  const [loadingOrders,     setLoadingOrders]     = useState(true);
  const [loadingCategories, setLoadingCategories] = useState(true);

  // Product modal
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct,   setEditingProduct]   = useState(null);
  const [productForm,      setProductForm]      = useState(EMPTY_PRODUCT_FORM);
  const [uploading,        setUploading]        = useState(false);
  const [savingProduct,    setSavingProduct]    = useState(false);
  const fileInputRef = useRef();

  // Category modal
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingCat,   setEditingCat]   = useState(null);
  const [catForm,      setCatForm]      = useState(EMPTY_CAT_FORM);
  const [savingCat,    setSavingCat]    = useState(false);

  useEffect(() => {
    fetchProducts();
    fetchOrders();
    fetchCategories();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoadingProducts(true);
      const res = await getAdminProducts();
      setProducts(res.data.products || []);
    } catch { toast.error('Failed to load products'); }
    finally { setLoadingProducts(false); }
  };

  const fetchOrders = async () => {
    try {
      setLoadingOrders(true);
      const res = await getOrders();
      setOrders(res.data.orders || []);
    } catch { toast.error('Failed to load orders'); }
    finally { setLoadingOrders(false); }
  };

  const fetchCategories = async () => {
    try {
      setLoadingCategories(true);
      const res = await getCategories();
      setCategories(res.data.categories || []);
    } catch { toast.error('Failed to load categories'); }
    finally { setLoadingCategories(false); }
  };

  const handleLogout = () => {
    Cookies.remove('khareef_admin_token');
    router.replace('/admin-login');
  };

  // ============ PRODUCT HANDLERS ============
  const openAddProduct = () => {
    setEditingProduct(null);
    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      category: categories[0]?.name || '',
    });
    setShowProductModal(true);
  };

  const openEditProduct = (product) => {
    setEditingProduct(product);
    setProductForm({
      name:          product.name || '',
      nameAr:        product.nameAr || '',
      category:      product.category || categories[0]?.name || '',
      price:         product.price?.toString() || '',
      description:   product.description || '',
      descriptionAr: product.descriptionAr || '',
      colors:        Array.isArray(product.colors) ? product.colors.join(', ') : '',
      quantity:      product.quantity?.toString() || '',
      images:        product.images || [],
    });
    setShowProductModal(true);
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const urls = await Promise.all(
        files.map((file) => {
          return new Promise((resolve, reject) => {
            const uniqueName = 'products/' + Date.now() + '-' + file.name;
            const storageRef = ref(storage, uniqueName);
            const uploadTask = uploadBytesResumable(storageRef, file);
            uploadTask.on(
              'state_changed',
              null,
              (error) => reject(error),
              async () => {
                const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                resolve(downloadURL);
              }
            );
          });
        })
      );
      setProductForm(f => ({ ...f, images: [...f.images, ...urls] }));
      toast.success(urls.length + ' image(s) uploaded successfully');
    } catch (err) {
      toast.error('Upload failed: ' + err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeImage = (idx) => {
    setProductForm(f => ({ ...f, images: f.images.filter((_, i) => i !== idx) }));
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!productForm.name || !productForm.price || !productForm.category) {
      toast.error('Name, category and price are required');
      return;
    }
    setSavingProduct(true);
    try {
      const data = {
        ...productForm,
        price:    parseFloat(productForm.price),
        quantity: parseInt(productForm.quantity) || 0,
        colors:   productForm.colors.split(',').map(c => c.trim()).filter(Boolean),
      };
      if (editingProduct) {
        await updateProduct(editingProduct.id, data);
        toast.success('Product updated!');
      } else {
        await createProduct(data);
        toast.success('Product created!');
      }
      setShowProductModal(false);
      fetchProducts();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Save failed');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    try {
      await deleteProduct(product.id);
      toast.success('Product deleted');
      fetchProducts();
    } catch { toast.error('Delete failed'); }
  };

  // ============ CATEGORY HANDLERS ============
  const openAddCat = () => {
    setEditingCat(null);
    setCatForm(EMPTY_CAT_FORM);
    setShowCatModal(true);
  };

  const openEditCat = (cat) => {
    setEditingCat(cat);
    setCatForm({
      name:   cat.nameLabel || cat.name,
      nameAr: cat.nameAr || '',
      color:  cat.color || '#c9a84c',
    });
    setShowCatModal(true);
  };

  const handleSaveCat = async (e) => {
    e.preventDefault();
    if (!catForm.name) { toast.error('Category name is required'); return; }
    setSavingCat(true);
    try {
      if (editingCat) {
        await updateCategory(editingCat.id, catForm);
        toast.success('Category updated!');
      } else {
        await createCategory(catForm);
        toast.success('Category created!');
      }
      setShowCatModal(false);
      fetchCategories();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Save failed');
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCat = async (cat) => {
    if (!window.confirm(`Delete category "${cat.nameLabel || cat.name}"?\nProducts using it must be reassigned first.`)) return;
    try {
      await deleteCategory(cat.id);
      toast.success('Category deleted');
      fetchCategories();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Delete failed');
    }
  };

  // ============ ORDER HANDLERS ============
  const handleStatusChange = async (orderId, status) => {
    try {
      await updateOrderStatus(orderId, status);
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
      toast.success('Status updated');
    } catch { toast.error('Failed to update status'); }
  };

  const totalRevenue = orders
    .filter(o => o.status !== 'cancelled')
    .reduce((s, o) => s + (o.total || 0), 0);

  const TABS = [
    { id: 'overview',    label: 'Overview',    icon: FiGrid },
    { id: 'categories',  label: 'Categories',  icon: FiTag },
    { id: 'products',    label: 'Products',    icon: FiPackage },
    { id: 'orders',      label: 'Orders',      icon: FiShoppingBag },
  ];

  return (
    <>
      <Head>
        <title>Admin Dashboard | Khareef</title>
        <meta name="robots" content="noindex" />
      </Head>
      <Toaster position="top-right" />

      <div className="min-h-screen" style={{ background: 'var(--color-bg)' }}>
        {/* Top Bar */}
        <header
          className="sticky top-0 z-40 border-b px-6 py-3 flex items-center justify-between"
          style={{ background: 'var(--color-bg-card)', borderColor: 'var(--color-border)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(201,168,76,0.12)' }}>
              <span className="font-display font-bold" style={{ color: 'var(--color-gold)' }}>K</span>
            </div>
            <div>
              <p className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>Khareef Admin</p>
              <p className="text-xs opacity-40" style={{ color: 'var(--color-text)' }}>Dashboard</p>
            </div>
          </div>
          <button onClick={handleLogout}
            className="flex items-center gap-2 text-sm opacity-60 hover:opacity-100 transition-opacity"
            style={{ color: 'var(--color-text)' }}>
            <FiLogOut size={16} /> Logout
          </button>
        </header>

        <div className="flex">
          {/* Sidebar */}
          <aside className="w-56 min-h-[calc(100vh-52px)] sticky top-[52px] border-e p-4 space-y-1 hidden md:block"
            style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-card)' }}>
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setTab(id)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all"
                style={{
                  background: tab === id ? 'rgba(201,168,76,0.1)' : 'transparent',
                  color: tab === id ? 'var(--color-gold)' : 'var(--color-text)',
                  opacity: tab === id ? 1 : 0.6,
                }}>
                <Icon size={16} /> {label}
              </button>
            ))}
          </aside>

          {/* Main */}
          <main className="flex-1 p-4 md:p-8 min-w-0">
            {/* Mobile tabs */}
            <div className="flex gap-2 mb-6 md:hidden overflow-x-auto pb-1">
              {TABS.map(({ id, label }) => (
                <button key={id} onClick={() => setTab(id)}
                  className="flex-shrink-0 px-3 py-2 rounded-xl text-xs font-medium capitalize transition-all"
                  style={{
                    background: tab === id ? 'var(--color-gold)' : 'var(--color-bg-card)',
                    color: tab === id ? '#fff' : 'var(--color-text)',
                    border: '1px solid var(--color-border)',
                  }}>
                  {label}
                </button>
              ))}
            </div>

            {/* ====== OVERVIEW ====== */}
            {tab === 'overview' && (
              <div className="space-y-6 animate-fade-in">
                <h1 className="text-2xl font-display font-bold" style={{ color: 'var(--color-text)' }}>Overview</h1>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  {[
                    { label: 'Categories', value: categories.length, icon: FiTag,        color: '#8b5cf6' },
                    { label: 'Products',   value: products.length,   icon: FiPackage,    color: 'var(--color-gold)' },
                    { label: 'Orders',     value: orders.length,     icon: FiShoppingBag,color: '#3b82f6' },
                    { label: 'Revenue (SAR)', value: totalRevenue.toFixed(2), icon: FiList, color: '#22c55e' },
                  ].map(({ label, value, icon: Icon, color }) => (
                    <div key={label} className="p-6 rounded-2xl"
                      style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)' }}>
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-sm opacity-50" style={{ color: 'var(--color-text)' }}>{label}</p>
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                          style={{ background: `${color}18` }}>
                          <Icon size={18} style={{ color }} />
                        </div>
                      </div>
                      <p className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>{value}</p>
                    </div>
                  ))}
                </div>
                <div>
                  <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--color-text)' }}>Recent Orders</h2>
                  {loadingOrders ? <TableSkeleton rows={3} /> : (
                    <div className="space-y-3">
                      {orders.slice(0, 5).map(order => (
                        <div key={order.id} className="flex items-center gap-4 p-4 rounded-2xl"
                          style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)' }}>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm" style={{ color: 'var(--color-text)' }}>{order.customerName}</p>
                            <p className="text-xs opacity-40" style={{ color: 'var(--color-text)' }}>{order.phone}</p>
                          </div>
                          <span className="text-sm font-bold" style={{ color: 'var(--color-gold)' }}>
                            {order.total?.toFixed(2)} SAR
                          </span>
                          <span className="badge text-xs capitalize"
                            style={STATUS_COLORS[order.status] || STATUS_COLORS.pending}>
                            {order.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ====== CATEGORIES ====== */}
            {tab === 'categories' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-display font-bold" style={{ color: 'var(--color-text)' }}>Categories</h1>
                    <p className="text-sm opacity-50 mt-0.5" style={{ color: 'var(--color-text)' }}>
                      Manage product categories. These appear in the store and product form.
                    </p>
                  </div>
                  <button onClick={openAddCat} className="btn-primary">
                    <FiPlus size={16} /> Add Category
                  </button>
                </div>

                {loadingCategories ? <TableSkeleton rows={4} /> : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {categories.length === 0 ? (
                      <div className="col-span-3 text-center py-16 opacity-30" style={{ color: 'var(--color-text)' }}>
                        No categories yet. Add your first category!
                      </div>
                    ) : categories.map(cat => (
                      <div key={cat.id} className="p-5 rounded-2xl flex items-center gap-4"
                        style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)' }}>
                        {/* Color swatch */}
                        <div className="w-12 h-12 rounded-xl flex-shrink-0 flex items-center justify-center"
                          style={{ background: `${cat.color}18` }}>
                          <div className="w-5 h-5 rounded-full" style={{ background: cat.color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold" style={{ color: 'var(--color-text)' }}>
                            {cat.nameLabel || cat.name}
                          </p>
                          {cat.nameAr && (
                            <p className="text-sm opacity-50" dir="rtl" style={{ color: 'var(--color-text)' }}>
                              {cat.nameAr}
                            </p>
                          )}
                          <p className="text-xs mt-1 opacity-30 font-mono" style={{ color: 'var(--color-text)' }}>
                            key: {cat.name}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => openEditCat(cat)}
                            className="p-2 rounded-lg transition-all hover:opacity-70"
                            style={{ background: 'rgba(59,130,246,0.1)', color: '#3b82f6' }}>
                            <FiEdit2 size={14} />
                          </button>
                          <button onClick={() => handleDeleteCat(cat)}
                            className="p-2 rounded-lg transition-all hover:opacity-70"
                            style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                            <FiTrash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ====== PRODUCTS ====== */}
            {tab === 'products' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between">
                  <h1 className="text-2xl font-display font-bold" style={{ color: 'var(--color-text)' }}>Products</h1>
                  <button
                    onClick={openAddProduct}
                    disabled={categories.length === 0}
                    title={categories.length === 0 ? 'Add a category first' : ''}
                    className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <FiPlus size={16} />
                    {categories.length === 0 ? 'Add a category first' : 'Add Product'}
                  </button>
                </div>

                {categories.length === 0 && (
                  <div className="p-4 rounded-2xl text-sm"
                    style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', color: '#d97706' }}>
                    ⚠️ You need to create at least one category before adding products.{' '}
                    <button onClick={() => setTab('categories')} className="underline font-semibold">
                      Go to Categories →
                    </button>
                  </div>
                )}

                {loadingProducts ? <TableSkeleton rows={6} /> : (
                  <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid var(--color-border)' }}>
                    <table className="w-full text-sm">
                      <thead>
                        <tr style={{ background: 'var(--color-bg)', borderBottom: '1px solid var(--color-border)' }}>
                          {['Image','Name','Category','Price','Stock','Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-start font-medium opacity-50"
                              style={{ color: 'var(--color-text)' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {products.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="text-center py-12 opacity-30"
                              style={{ color: 'var(--color-text)' }}>
                              No products yet.
                            </td>
                          </tr>
                        ) : products.map((product, i) => (
                          <tr key={product.id} style={{
                            background: i % 2 === 0 ? 'var(--color-bg-card)' : 'var(--color-bg)',
                            borderTop: '1px solid var(--color-border)',
                          }}>
                            <td className="px-4 py-3">
                              <div className="w-12 h-12 rounded-xl overflow-hidden"
                                style={{ background: 'var(--color-border)' }}>
                                {product.images?.[0] && (
                                  <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium" style={{ color: 'var(--color-text)' }}>{product.name}</p>
                              <p className="text-xs opacity-40" style={{ color: 'var(--color-text)' }}>{product.nameAr}</p>
                            </td>
                            <td className="px-4 py-3">
                              <span className="badge capitalize"
                                style={{ background: 'rgba(201,168,76,0.1)', color: 'var(--color-gold)' }}>
                                {product.category}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-semibold" style={{ color: 'var(--color-gold)' }}>
                              {product.price?.toFixed(2)} SAR
                            </td>
                            <td className="px-4 py-3" style={{ color: 'var(--color-text)' }}>
                              <span className={`font-semibold ${product.quantity === 0 ? 'text-red-500' : ''}`}>
                                {product.quantity ?? '—'}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex gap-2">
                                <button onClick={() => openEditProduct(product)}
                                  className="p-2 rounded-lg hover:opacity-70"
                                  style={{ background: 'rgba(59,130,246,0.1)', color: '#3b82f6' }}>
                                  <FiEdit2 size={14} />
                                </button>
                                <button onClick={() => handleDeleteProduct(product)}
                                  className="p-2 rounded-lg hover:opacity-70"
                                  style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                                  <FiTrash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* ====== ORDERS ====== */}
            {tab === 'orders' && (
              <div className="space-y-6 animate-fade-in">
                <h1 className="text-2xl font-display font-bold" style={{ color: 'var(--color-text)' }}>Orders</h1>
                {loadingOrders ? <TableSkeleton rows={8} /> : (
                  <div className="space-y-4">
                    {orders.length === 0 ? (
                      <div className="text-center py-16 opacity-30" style={{ color: 'var(--color-text)' }}>No orders yet.</div>
                    ) : orders.map(order => (
                      <div key={order.id} className="p-5 rounded-2xl"
                        style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)' }}>
                        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                          <div>
                            <p className="font-semibold" style={{ color: 'var(--color-text)' }}>{order.customerName}</p>
                            <p className="text-sm opacity-50" style={{ color: 'var(--color-text)' }}>
                              {order.phone} · {order.address}
                            </p>
                            {order.createdAt && (
                              <p className="text-xs opacity-30 mt-0.5" style={{ color: 'var(--color-text)' }}>
                                {new Date(order.createdAt).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-lg font-bold" style={{ color: 'var(--color-gold)' }}>
                              {order.total?.toFixed(2)} SAR
                            </span>
                            <select
                              value={order.status || 'pending'}
                              onChange={(e) => handleStatusChange(order.id, e.target.value)}
                              className="text-xs px-2 py-1.5 rounded-lg border outline-none font-medium"
                              style={{
                                background: STATUS_COLORS[order.status]?.bg || STATUS_COLORS.pending.bg,
                                color: STATUS_COLORS[order.status]?.color || STATUS_COLORS.pending.color,
                                borderColor: 'transparent',
                              }}>
                              {['pending','confirmed','shipped','delivered','cancelled'].map(s => (
                                <option key={s} value={s}
                                  style={{ background: 'var(--color-bg-card)', color: 'var(--color-text)' }}>
                                  {s.charAt(0).toUpperCase() + s.slice(1)}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div className="space-y-2">
                          {(order.items || []).map((item, i) => (
                            <div key={i} className="flex items-center gap-3 text-sm">
                              {item.image && (
                                <img src={item.image} alt={item.name}
                                  className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                              )}
                              <span className="flex-1 opacity-70" style={{ color: 'var(--color-text)' }}>
                                {item.name} {item.color && `(${item.color})`} ×{item.quantity}
                              </span>
                              <span className="font-medium" style={{ color: 'var(--color-text)' }}>
                                {(item.price * item.quantity).toFixed(2)} SAR
                              </span>
                            </div>
                          ))}
                        </div>
                        <p className="text-xs opacity-30 mt-2 font-mono" style={{ color: 'var(--color-text)' }}>
                          ID: {order.id}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* ============ PRODUCT MODAL ============ */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowProductModal(false)} />
          <div className="relative w-full max-w-2xl my-8 rounded-3xl p-6 md:p-8"
            style={{ background: 'var(--color-bg-card)', boxShadow: 'var(--shadow-lg)' }}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-display font-semibold" style={{ color: 'var(--color-text)' }}>
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button onClick={() => setShowProductModal(false)} className="p-2 rounded-xl hover:opacity-70"
                style={{ color: 'var(--color-text)' }}>
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: 'var(--color-text)' }}>
                    Name (English) *
                  </label>
                  <input className="input-field" value={productForm.name} required
                    onChange={e => setProductForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="Product name" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: 'var(--color-text)' }}>
                    Name (Arabic)
                  </label>
                  <input className="input-field" dir="rtl" value={productForm.nameAr}
                    onChange={e => setProductForm(f => ({ ...f, nameAr: e.target.value }))}
                    placeholder="اسم المنتج" />
                </div>

                {/* Category Dropdown — dynamic from DB */}
                <div>
                  <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: 'var(--color-text)' }}>
                    Category *
                  </label>
                  <select className="input-field" value={productForm.category} required
                    onChange={e => setProductForm(f => ({ ...f, category: e.target.value }))}>
                    <option value="" disabled>Select a category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.name}
                        style={{ background: 'var(--color-bg-card)', color: 'var(--color-text)' }}>
                        {cat.nameLabel || cat.name}{cat.nameAr ? ` — ${cat.nameAr}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: 'var(--color-text)' }}>
                    Price (SAR) *
                  </label>
                  <input type="number" min="0" step="0.01" className="input-field"
                    value={productForm.price} required
                    onChange={e => setProductForm(f => ({ ...f, price: e.target.value }))}
                    placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: 'var(--color-text)' }}>
                    Stock Quantity
                  </label>
                  <input type="number" min="0" className="input-field" value={productForm.quantity}
                    onChange={e => setProductForm(f => ({ ...f, quantity: e.target.value }))}
                    placeholder="0" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: 'var(--color-text)' }}>
                    Colors (comma-separated)
                  </label>
                  <input className="input-field" value={productForm.colors}
                    onChange={e => setProductForm(f => ({ ...f, colors: e.target.value }))}
                    placeholder="#FF5733, Gold, Silver" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: 'var(--color-text)' }}>
                  Description (English)
                </label>
                <textarea rows={2} className="input-field resize-none" value={productForm.description}
                  onChange={e => setProductForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Product description..." />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: 'var(--color-text)' }}>
                  Description (Arabic)
                </label>
                <textarea rows={2} dir="rtl" className="input-field resize-none" value={productForm.descriptionAr}
                  onChange={e => setProductForm(f => ({ ...f, descriptionAr: e.target.value }))}
                  placeholder="وصف المنتج..." />
              </div>

              {/* Images */}
              <div>
                <label className="block text-xs font-medium mb-2 opacity-60" style={{ color: 'var(--color-text)' }}>
                  Product Images
                </label>
                <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border-2 border-dashed transition-all hover:opacity-70 disabled:opacity-40"
                  style={{ borderColor: 'var(--color-border)', color: 'var(--color-text)' }}>
                  <FiUpload size={16} />
                  {uploading ? 'Uploading...' : 'Upload Images'}
                </button>
                <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden"
                  onChange={handleImageUpload} />
                {productForm.images.length > 0 && (
                  <div className="flex gap-2 mt-3 flex-wrap">
                    {productForm.images.map((url, i) => (
                      <div key={i} className="relative group w-16 h-16">
                        <img src={url} alt="" className="w-16 h-16 rounded-xl object-cover" />
                        <button type="button" onClick={() => removeImage(i)}
                          className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"
                          style={{ background: '#ef4444' }}>
                          <FiX size={10} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={savingProduct}
                  className="btn-primary flex-1 justify-center disabled:opacity-60">
                  {savingProduct ? 'Saving...' : editingProduct ? 'Update Product' : 'Create Product'}
                </button>
                <button type="button" onClick={() => setShowProductModal(false)} className="btn-secondary px-6">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============ CATEGORY MODAL ============ */}
      {showCatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowCatModal(false)} />
          <div className="relative w-full max-w-sm rounded-3xl p-6"
            style={{ background: 'var(--color-bg-card)', boxShadow: 'var(--shadow-lg)' }}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-display font-semibold" style={{ color: 'var(--color-text)' }}>
                {editingCat ? 'Edit Category' : 'Add Category'}
              </h2>
              <button onClick={() => setShowCatModal(false)} className="p-2 rounded-xl hover:opacity-70"
                style={{ color: 'var(--color-text)' }}>
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveCat} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: 'var(--color-text)' }}>
                  Name (English) *
                </label>
                <input className="input-field" value={catForm.name} required
                  onChange={e => setCatForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Cookware" />
                <p className="text-xs mt-1 opacity-40" style={{ color: 'var(--color-text)' }}>
                  Saved as lowercase key: "{catForm.name.toLowerCase()}"
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: 'var(--color-text)' }}>
                  Name (Arabic)
                </label>
                <input className="input-field" dir="rtl" value={catForm.nameAr}
                  onChange={e => setCatForm(f => ({ ...f, nameAr: e.target.value }))}
                  placeholder="مثال: أواني الطهي" />
              </div>

              <div>
                <label className="block text-xs font-medium mb-2 opacity-60" style={{ color: 'var(--color-text)' }}>
                  Color
                </label>
                <div className="flex items-center gap-3">
                  <input type="color" value={catForm.color}
                    onChange={e => setCatForm(f => ({ ...f, color: e.target.value }))}
                    className="w-12 h-10 rounded-lg cursor-pointer border"
                    style={{ borderColor: 'var(--color-border)' }} />
                  <input className="input-field flex-1" value={catForm.color}
                    onChange={e => setCatForm(f => ({ ...f, color: e.target.value }))}
                    placeholder="#c9a84c" />
                  <div className="w-10 h-10 rounded-xl flex-shrink-0"
                    style={{ background: catForm.color }} />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={savingCat}
                  className="btn-primary flex-1 justify-center disabled:opacity-60">
                  {savingCat ? 'Saving...' : editingCat ? 'Update' : 'Create'}
                </button>
                <button type="button" onClick={() => setShowCatModal(false)} className="btn-secondary px-6">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default withAdminAuth(AdminDashboard);
