import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { FiShoppingCart, FiMinus, FiPlus, FiArrowLeft } from 'react-icons/fi';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast, ToastComponent } = useToast();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    api.get(`/products/${slug}`)
      .then(res => setProduct(res.data))
      .catch(() => navigate('/products'))
      .finally(() => setLoading(false));
  }, [slug]);

  const addToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setAdding(true);
    try {
      await api.post('/cart', { product_id: product.id, quantity });
      showToast(`${product.name} added to cart!`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add to cart', 'error');
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <div className="main-content"><div className="loading"><div className="spinner"></div></div></div>;
  if (!product) return null;

  return (
    <div className="main-content">
      {ToastComponent}
      <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>
        <button onClick={() => navigate(-1)} className="btn btn-outline btn-sm mb-6">
          <FiArrowLeft /> Back
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'start' }}>
          {/* Image */}
          <div style={{
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
            border: '1px solid var(--border)',
            background: 'var(--bg-secondary)',
            aspectRatio: '1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            {product.image_url ? (
              <img src={product.image_url} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span style={{ fontSize: '6rem', opacity: 0.3 }}>📦</span>
            )}
          </div>

          {/* Details */}
          <div>
            <div className="product-card-category" style={{ marginBottom: 12 }}>
              {product.category?.name}
            </div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: 16 }}>{product.name}</h1>
            <div style={{ fontSize: '2.5rem', fontWeight: 900, color: 'var(--accent)', marginBottom: 24 }}>
              ₱{parseFloat(product.price).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
            </div>

            <div style={{ marginBottom: 24, color: 'var(--text-secondary)', lineHeight: 1.8 }}>
              {product.description || 'No description available for this product.'}
            </div>

            <div style={{ marginBottom: 24 }}>
              <span className={`status-badge ${product.stock > 0 ? 'status-confirmed' : 'status-cancelled'}`}>
                {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
              </span>
            </div>

            {product.stock > 0 && (
              <>
                <div className="form-group">
                  <label className="form-label">Quantity</label>
                  <div className="cart-qty">
                    <button onClick={() => setQuantity(Math.max(1, quantity - 1))}><FiMinus /></button>
                    <span style={{ fontSize: '1.1rem' }}>{quantity}</span>
                    <button onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}><FiPlus /></button>
                  </div>
                </div>

                <div style={{ marginTop: 32 }}>
                  <button className="btn btn-accent btn-lg" onClick={addToCart} disabled={adding} style={{ minWidth: 200 }}>
                    <FiShoppingCart />
                    {adding ? 'Adding...' : 'Add to Cart'}
                  </button>
                </div>

                <div style={{ marginTop: 16, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  Subtotal: <strong style={{ color: 'var(--text-primary)' }}>₱{(parseFloat(product.price) * quantity).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</strong>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
