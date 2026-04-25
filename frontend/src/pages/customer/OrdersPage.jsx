import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import { FiEye, FiPackage } from 'react-icons/fi';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await api.get('/orders', { params: { page } });
      setOrders(res.data.data || []);
      setPagination({ current: res.data.current_page, last: res.data.last_page });
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOrders(); }, [page]);

  if (loading) return <div className="main-content"><div className="loading"><div className="spinner"></div></div></div>;

  return (
    <div className="main-content">
      <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>
        <div className="page-header">
          <h1>My Orders</h1>
          <p>Track and manage your orders</p>
        </div>

        {orders.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📦</div>
            <h3>No orders yet</h3>
            <p>Start shopping to see your orders here</p>
            <Link to="/products" className="btn btn-primary mt-4">
              <FiPackage /> Shop Now
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {orders.map(order => (
              <Link key={order.id} to={`/orders/${order.id}`} style={{ textDecoration: 'none' }}>
                <div className="card" style={{ cursor: 'pointer' }}>
                  <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: 16 }}>
                    <div>
                      <div className="font-bold" style={{ fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: 4 }}>
                        {order.order_number}
                      </div>
                      <div className="text-sm text-muted">
                        {new Date(order.created_at).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <StatusBadge status={order.status} />
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--accent)' }}>
                        ₱{parseFloat(order.total).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                      </div>
                      <div className="text-sm text-muted">
                        {order.items?.length} item{order.items?.length !== 1 ? 's' : ''}
                      </div>
                    </div>
                    <div className="btn btn-outline btn-sm">
                      <FiEye /> View Details
                    </div>
                  </div>
                  {order.rider && (
                    <div style={{ marginTop: 12, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      🏍️ Rider: <strong>{order.rider.name}</strong> • {order.rider.phone}
                    </div>
                  )}
                </div>
              </Link>
            ))}

            {pagination.last > 1 && (
              <div className="pagination">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                {Array.from({ length: pagination.last }, (_, i) => (
                  <button key={i + 1} className={page === i + 1 ? 'active' : ''} onClick={() => setPage(i + 1)}>
                    {i + 1}
                  </button>
                ))}
                <button disabled={page >= pagination.last} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
