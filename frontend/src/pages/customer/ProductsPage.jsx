import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { FiSearch } from 'react-icons/fi';

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);

  const currentCategory = searchParams.get('category') || '';
  const currentSearch = searchParams.get('search') || '';
  const currentSort = searchParams.get('sort') || 'newest';
  const currentPage = parseInt(searchParams.get('page') || '1');

  useEffect(() => {
    api.get('/categories').then(res => setCategories(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = { page: currentPage, per_page: 12, sort: currentSort };
    if (currentCategory) params.category = currentCategory;
    if (currentSearch) params.search = currentSearch;

    api.get('/products', { params })
      .then(res => {
        setProducts(res.data.data || []);
        setPagination({
          current: res.data.current_page,
          last: res.data.last_page,
          total: res.data.total,
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currentCategory, currentSearch, currentSort, currentPage]);

  const updateParam = (key, value) => {
    const params = new URLSearchParams(searchParams);
    if (value) params.set(key, value);
    else params.delete(key);
    if (key !== 'page') params.delete('page');
    setSearchParams(params);
  };

  const [searchInput, setSearchInput] = useState(currentSearch);

  const handleSearch = (e) => {
    e.preventDefault();
    updateParam('search', searchInput);
  };

  return (
    <div className="main-content">
      <div className="container">
        <div className="page-header">
          <h1>Our Products</h1>
          <p>Browse our premium selection of pet supplies</p>
        </div>

        {/* Search & Filter */}
        <div className="search-bar">
          <form onSubmit={handleSearch} style={{ display: 'flex', flex: 1, gap: 12 }}>
            <input
              type="text"
              className="form-input"
              placeholder="Search products..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              <FiSearch />
            </button>
          </form>
          <select
            className="form-select"
            value={currentSort}
            onChange={(e) => updateParam('sort', e.target.value)}
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        {/* Category Chips */}
        <div className="category-chips">
          <button
            className={`category-chip ${!currentCategory ? 'active' : ''}`}
            onClick={() => updateParam('category', '')}
          >
            All
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              className={`category-chip ${currentCategory === cat.slug ? 'active' : ''}`}
              onClick={() => updateParam('category', cat.slug)}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Products */}
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <h3>No products found</h3>
            <p>Try adjusting your search or filters</p>
          </div>
        ) : (
          <>
            <p className="text-muted text-sm mb-4">{pagination.total} products found</p>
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

            {/* Pagination */}
            {pagination.last > 1 && (
              <div className="pagination">
                <button disabled={currentPage <= 1} onClick={() => updateParam('page', currentPage - 1)}>
                  Previous
                </button>
                {Array.from({ length: pagination.last }, (_, i) => (
                  <button
                    key={i + 1}
                    className={currentPage === i + 1 ? 'active' : ''}
                    onClick={() => updateParam('page', i + 1)}
                  >
                    {i + 1}
                  </button>
                ))}
                <button disabled={currentPage >= pagination.last} onClick={() => updateParam('page', currentPage + 1)}>
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
