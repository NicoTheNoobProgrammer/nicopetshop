import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../components/Toast';
import { FiTrash2, FiMinus, FiPlus, FiShoppingBag } from 'react-icons/fi';

export default function CartPage() {
  const [cart, setCart] = useState({ items: [], total: '0.00', count: 0 });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { showToast, ToastComponent } = useToast();

  // Checkout state
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutForm, setCheckoutForm] = useState({ shipping_address: '', notes: '' });
  const [ordering, setOrdering] = useState(false);

  const fetchCart = async () => {
    try {
      const res = await api.get('/cart');
      setCart(res.data);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCart(); }, []);

  const updateQty = async (id, quantity) => {
    try {
      await api.put(`/cart/${id}`, { quantity });
      fetchCart();
    } catch (err) {
      showToast(err.response?.data?.message || 'Error', 'error');
    }
  };

  const removeItem = async (id) => {
    try {
      await api.delete(`/cart/${id}`);
      showToast('Item removed');
      fetchCart();
    } catch {
      showToast('Error removing item', 'error');
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!checkoutForm.shipping_address.trim()) {
      showToast('Please enter shipping address', 'error');
      return;
    }
    setOrdering(true);
    try {
      const res = await api.post('/orders', checkoutForm);
      showToast('Order placed successfully!');
      navigate(`/orders/${res.data.id}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Checkout failed', 'error');
    } finally {
      setOrdering(false);
    }
  };

  if (loading) return <div className="main-content"><div className="loading"><div className="spinner"></div></div></div>;

  return (
    <div className="main-content">
      {ToastComponent}
      <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>
        <div className="page-header">
          <h1>Shopping Cart</h1>
          <p>{cart.count} item{cart.count !== 1 ? 's' : ''} in your cart</p>
        </div>

        {cart.items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🛒</div>
            <h3>Your cart is empty</h3>
            <p>Start shopping to add items to your cart</p>
            <Link to="/products" className="btn btn-primary mt-4">
              <FiShoppingBag /> Browse Products
            </Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 32, alignItems: 'start' }}>
            {/* Cart Items */}
            <div className="card" style={{ padding: 0 }}>
              {cart.items.map(item => (
                <div key={item.id} className="cart-item">
                  <div className="cart-item-img" style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    overflow: 'hidden',
                  }}>
                    {item.product?.image_url ? (
                      <img src={item.product.image_url} alt={item.product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <span style={{ fontSize: '2rem' }}>📦</span>
                    )}
                  </div>
                  <div className="cart-item-info">
                    <div className="cart-item-name">{item.product?.name}</div>
                    <div className="cart-item-price">₱{parseFloat(item.product?.price).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
                  </div>
                  <div className="cart-qty">
                    <button onClick={() => updateQty(item.id, Math.max(1, item.quantity - 1))}><FiMinus /></button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateQty(item.id, item.quantity + 1)}><FiPlus /></button>
                  </div>
                  <div style={{ fontWeight: 700, color: 'var(--accent)', minWidth: 80, textAlign: 'right' }}>
                    ₱{(parseFloat(item.product?.price) * item.quantity).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                  </div>
                  <button onClick={() => removeItem(item.id)} className="btn btn-sm" style={{ background: 'rgba(225,112,85,0.15)', color: 'var(--danger)', border: 'none' }}>
                    <FiTrash2 />
                  </button>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="order-summary">
              <div className="card">
                <h3 style={{ marginBottom: 20, fontWeight: 700 }}>Order Summary</h3>
                <div className="flex justify-between mb-4">
                  <span className="text-muted">Subtotal</span>
                  <span className="font-bold">₱{parseFloat(cart.total).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between mb-4">
                  <span className="text-muted">Delivery Fee</span>
                  <span className="font-bold">₱50.00</span>
                </div>
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, marginTop: 8 }}>
                  <div className="flex justify-between">
                    <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>Total</span>
                    <span style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--accent)' }}>
                      ₱{(parseFloat(cart.total) + 50).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {!showCheckout ? (
                  <button className="btn btn-accent btn-block btn-lg mt-6" onClick={() => setShowCheckout(true)}>
                    Proceed to Checkout
                  </button>
                ) : (
                  <form onSubmit={handleCheckout} className="mt-6">
                    <div className="form-group">
                      <label className="form-label">Shipping Address *</label>
                      <textarea
                        className="form-textarea"
                        placeholder="Enter your complete delivery address"
                        value={checkoutForm.shipping_address}
                        onChange={(e) => setCheckoutForm({ ...checkoutForm, shipping_address: e.target.value })}
                        required
                        rows={3}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Notes (optional)</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Special instructions"
                        value={checkoutForm.notes}
                        onChange={(e) => setCheckoutForm({ ...checkoutForm, notes: e.target.value })}
                      />
                    </div>
                    <button type="submit" className="btn btn-accent btn-block btn-lg" disabled={ordering}>
                      {ordering ? 'Placing Order...' : 'Place Order'}
                    </button>
                    <button type="button" className="btn btn-outline btn-block mt-2" onClick={() => setShowCheckout(false)}>
                      Cancel
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
