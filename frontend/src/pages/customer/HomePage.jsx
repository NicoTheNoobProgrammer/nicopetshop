import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { FiArrowRight, FiShoppingBag, FiTruck, FiShield } from 'react-icons/fi';

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    api.get('/products?per_page=8').then(res => setProducts(res.data.data || [])).catch(() => {});
    api.get('/categories').then(res => setCategories(res.data || [])).catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="hero">
        <div className="container">
          <div className="hero-content">
            <div className="hero-text">
              <h1>
                Premium Care for Your <span>Beloved Pets</span>
              </h1>
              <p>
                Discover top-quality pet food, accessories, and health products.
                Fast delivery right to your doorstep with real-time tracking.
              </p>
              <div className="hero-buttons">
                <Link to="/products" className="btn btn-accent btn-lg">
                  <FiShoppingBag /> Shop Now
                </Link>
                <Link to="/register" className="btn btn-outline btn-lg">
                  Join Now <FiArrowRight />
                </Link>
              </div>
            </div>
            <div className="hero-image">
              🐕
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="featured-section">
        <div className="container">
          <div className="stats-grid">
            <div className="card" style={{ textAlign: 'center', padding: 32 }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🚚</div>
              <h3 style={{ marginBottom: 8 }}>Fast Delivery</h3>
              <p className="text-muted text-sm">Track your orders in real-time with our delivery system</p>
            </div>
            <div className="card" style={{ textAlign: 'center', padding: 32 }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>⭐</div>
              <h3 style={{ marginBottom: 8 }}>Premium Quality</h3>
              <p className="text-muted text-sm">Only the best products for your furry friends</p>
            </div>
            <div className="card" style={{ textAlign: 'center', padding: 32 }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🛡️</div>
              <h3 style={{ marginBottom: 8 }}>Secure Shopping</h3>
              <p className="text-muted text-sm">Safe and reliable checkout experience</p>
            </div>
            <div className="card" style={{ textAlign: 'center', padding: 32 }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>💬</div>
              <h3 style={{ marginBottom: 8 }}>24/7 Support</h3>
              <p className="text-muted text-sm">We're always here to help with your pet needs</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="featured-section" style={{ paddingTop: 0 }}>
          <div className="container">
            <h2 className="section-title">Shop by Category</h2>
            <p className="section-subtitle">Browse our wide range of pet products</p>
            <div className="stats-grid">
              {categories.map(cat => (
                <Link key={cat.id} to={`/products?category=${cat.slug}`} style={{ textDecoration: 'none' }}>
                  <div className="card" style={{ textAlign: 'center', cursor: 'pointer', padding: 32 }}>
                    <h3 style={{ marginBottom: 8, color: 'var(--text-primary)' }}>{cat.name}</h3>
                    <p className="text-muted text-sm">{cat.description}</p>
                    <p style={{ color: 'var(--primary-light)', marginTop: 8, fontSize: '0.85rem', fontWeight: 600 }}>
                      {cat.products_count || 0} Products
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Products */}
      {products.length > 0 && (
        <section className="featured-section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="section-title">Featured Products</h2>
                <p className="section-subtitle" style={{ marginBottom: 0 }}>Our latest arrivals</p>
              </div>
              <Link to="/products" className="btn btn-outline">
                View All <FiArrowRight />
              </Link>
            </div>
            <div className="product-grid">
              {products.map(product => (
                <Link key={product.id} to={`/products/${product.slug}`} style={{ textDecoration: 'none' }}>
                  <div className="product-card">
                    <div className="product-card-img">
                      {product.image_url ? (
                        <img src={product.image_url} alt={product.name} />
                      ) : (
                        <span className="no-image">📦</span>
                      )}
                    </div>
                    <div className="product-card-body">
                      <div className="product-card-category">{product.category?.name}</div>
                      <div className="product-card-name">{product.name}</div>
                      <div className="product-card-price">₱{parseFloat(product.price).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
                      <div className={`product-card-stock ${product.stock < 10 ? 'low' : ''}`}>
                        {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-brand">
              <h3>🐾 NicoPetshop</h3>
              <p>Your one-stop shop for premium pet supplies. We provide the best products for your beloved companions with fast delivery and excellent service.</p>
            </div>
            <div className="footer-links">
              <h4>Quick Links</h4>
              <Link to="/products">All Products</Link>
              <Link to="/orders">My Orders</Link>
              <Link to="/cart">Cart</Link>
            </div>
            <div className="footer-links">
              <h4>Contact</h4>
              <a href="#">support@nicopetshop.com</a>
              <a href="#">+63 917 123 4567</a>
              <a href="#">Manila, Philippines</a>
            </div>
          </div>
          <div className="footer-bottom">
            © 2026 NicoPetshop. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
