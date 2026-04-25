import { useState, useEffect } from 'react';
import api from '../../services/api';
import { useToast } from '../../components/Toast';
import { FiPlus, FiEdit, FiTrash2, FiSearch, FiX } from 'react-icons/fi';

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const { showToast, ToastComponent } = useToast();

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', price: '', stock: '', category_id: '', is_active: true });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [saving, setSaving] = useState(false);

  // Category modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/products', { params: { page, search: search || undefined } });
      setProducts(res.data.data || []);
      setPagination({ current: res.data.current_page, last: res.data.last_page, total: res.data.total });
    } catch {}
    setLoading(false);
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/admin/categories');
      setCategories(res.data || []);
    } catch {}
  };

  useEffect(() => { fetchProducts(); }, [page, search]);
  useEffect(() => { fetchCategories(); }, []);

  const openCreate = () => {
    setEditProduct(null);
    setForm({ name: '', description: '', price: '', stock: '', category_id: categories[0]?.id || '', is_active: true });
    setImageFile(null);
    setImagePreview(null);
    setModalOpen(true);
  };

  const openEdit = (product) => {
    setEditProduct(product);
    setForm({
      name: product.name,
      description: product.description || '',
      price: product.price,
      stock: product.stock,
      category_id: product.category_id,
      is_active: product.is_active,
    });
    setImageFile(null);
    setImagePreview(product.image_url);
    setModalOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    const formData = new FormData();
    formData.append('name', form.name);
    formData.append('description', form.description);
    formData.append('price', form.price);
    formData.append('stock', form.stock);
    formData.append('category_id', form.category_id);
    formData.append('is_active', form.is_active ? '1' : '0');
    if (imageFile) formData.append('image', imageFile);

    try {
      if (editProduct) {
        formData.append('_method', 'POST');
        await api.post(`/admin/products/${editProduct.id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showToast('Product updated!');
      } else {
        await api.post('/admin/products', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showToast('Product created!');
      }
      setModalOpen(false);
      fetchProducts();
    } catch (err) {
      const errors = err.response?.data?.errors;
      if (errors) {
        showToast(Object.values(errors).flat().join(' '), 'error');
      } else {
        showToast(err.response?.data?.message || 'Failed to save', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (id) => {
    if (!confirm('Delete this product?')) return;
    try {
      await api.delete(`/admin/products/${id}`);
      showToast('Product deleted');
      fetchProducts();
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed', 'error');
    }
  };

  const addCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/categories', { name: catName, description: catDesc });
      showToast('Category added!');
      fetchCategories();
      setCatModalOpen(false);
      setCatName('');
      setCatDesc('');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed', 'error');
    }
  };

  return (
    <div className="main-content">
      {ToastComponent}
      <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>
        <div className="flex justify-between items-center mb-6" style={{ flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              Manage Products
            </h1>
            <p className="text-muted">{pagination.total || 0} total products</p>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-outline" onClick={() => setCatModalOpen(true)}>
              <FiPlus /> Category
            </button>
            <button className="btn btn-primary" onClick={openCreate}>
              <FiPlus /> Add Product
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="search-bar">
          <form onSubmit={(e) => { e.preventDefault(); setPage(1); }} style={{ display: 'flex', flex: 1, gap: 12 }}>
            <input
              type="text"
              className="form-input"
              placeholder="Search products..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
            <button type="submit" className="btn btn-primary"><FiSearch /></button>
          </form>
        </div>

        {/* Products Table */}
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : (
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map(product => (
                  <tr key={product.id}>
                    <td>
                      <div style={{ width: 50, height: 50, borderRadius: 'var(--radius-sm)', overflow: 'hidden', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {product.image_url ? (
                          <img src={product.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <span>📦</span>
                        )}
                      </div>
                    </td>
                    <td className="font-bold">{product.name}</td>
                    <td className="text-muted">{product.category?.name}</td>
                    <td className="text-accent font-bold">₱{parseFloat(product.price).toFixed(2)}</td>
                    <td><span className={product.stock < 10 ? 'text-danger font-bold' : ''}>{product.stock}</span></td>
                    <td>{product.is_active ? <span className="status-badge status-confirmed">Active</span> : <span className="status-badge status-cancelled">Inactive</span>}</td>
                    <td>
                      <div className="flex gap-2">
                        <button className="btn btn-outline btn-sm" onClick={() => openEdit(product)}><FiEdit /></button>
                        <button className="btn btn-danger btn-sm" onClick={() => deleteProduct(product.id)}><FiTrash2 /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.last > 1 && (
          <div className="pagination">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            {Array.from({ length: pagination.last }, (_, i) => (
              <button key={i + 1} className={page === i + 1 ? 'active' : ''} onClick={() => setPage(i + 1)}>{i + 1}</button>
            ))}
            <button disabled={page >= pagination.last} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}

        {/* Product Modal */}
        {modalOpen && (
          <div className="modal-overlay" onClick={() => setModalOpen(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>{editProduct ? 'Edit Product' : 'Add New Product'}</h2>
                <button className="modal-close" onClick={() => setModalOpen(false)}><FiX /></button>
              </div>
              <form onSubmit={handleSave}>
                <div className="form-group">
                  <label className="form-label">Product Name *</label>
                  <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div className="form-group">
                    <label className="form-label">Price *</label>
                    <input type="number" step="0.01" className="form-input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Stock *</label>
                    <input type="number" className="form-input" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select className="form-select" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} required>
                    <option value="">Select category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Product Image</label>
                  <input type="file" className="form-input form-file-input" accept="image/*" onChange={handleImageChange} />
                  {imagePreview && (
                    <img src={imagePreview} alt="Preview" style={{ marginTop: 12, maxHeight: 150, borderRadius: 'var(--radius-md)' }} />
                  )}
                </div>
                <div className="form-group">
                  <label className="flex items-center gap-2" style={{ cursor: 'pointer' }}>
                    <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                    <span className="form-label" style={{ margin: 0 }}>Active (visible to customers)</span>
                  </label>
                </div>
                <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={saving}>
                  {saving ? 'Saving...' : editProduct ? 'Update Product' : 'Create Product'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Category Modal */}
        {catModalOpen && (
          <div className="modal-overlay" onClick={() => setCatModalOpen(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
              <div className="modal-header">
                <h2>Add Category</h2>
                <button className="modal-close" onClick={() => setCatModalOpen(false)}><FiX /></button>
              </div>
              <form onSubmit={addCategory}>
                <div className="form-group">
                  <label className="form-label">Category Name *</label>
                  <input type="text" className="form-input" value={catName} onChange={(e) => setCatName(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} rows={2} />
                </div>
                <button type="submit" className="btn btn-primary btn-block">Add Category</button>
              </form>

              {/* Existing categories */}
              <div style={{ marginTop: 24 }}>
                <h4 style={{ marginBottom: 12, fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Existing Categories</h4>
                {categories.map(cat => (
                  <div key={cat.id} className="flex justify-between items-center" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <span>{cat.name} <span className="text-muted text-sm">({cat.products_count || 0})</span></span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
