import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../components/Toast';
import { FiMapPin, FiPackage, FiTruck, FiDollarSign, FiCheckCircle } from 'react-icons/fi';

export default function RiderDashboardPage() {
  const [deliveries, setDeliveries] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('active');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const { showToast, ToastComponent } = useToast();

  const fetchDeliveries = async () => {
    setLoading(true);
    try {
      const res = await api.get('/rider/deliveries', { params: { page, status: filter } });
      setDeliveries(res.data.data || []);
      setPagination({ current: res.data.current_page, last: res.data.last_page });
    } catch {}
    setLoading(false);
  };

  const fetchStats = async () => {
    try {
      const res = await api.get('/rider/stats');
      setStats(res.data);
    } catch {}
  };

  useEffect(() => { fetchDeliveries(); }, [page, filter]);
  useEffect(() => { fetchStats(); }, []);

  const updateMyLocation = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation not supported', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await api.post('/rider/location', {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
          showToast('Location updated!');
        } catch {
          showToast('Failed to update location', 'error');
        }
      },
      () => showToast('Location permission denied', 'error')
    );
  };

  const updateStatus = async (deliveryId, newStatus) => {
    try {
      await api.put(`/rider/deliveries/${deliveryId}/status`, { status: newStatus });
      showToast(`Status updated to ${newStatus.replace(/_/g, ' ')}`);
      fetchDeliveries();
      fetchStats();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const nextStatusMap = {
    pending: 'confirmed',
    confirmed: 'preparing',
    preparing: 'out_for_delivery',
    out_for_delivery: 'delivered',
  };

  return (
    <div className="main-content">
      {ToastComponent}
      <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>
        <div className="flex justify-between items-center mb-6" style={{ flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              Rider Dashboard
            </h1>
            <p className="text-muted">Manage your deliveries</p>
          </div>
          <button className="btn btn-primary" onClick={updateMyLocation}>
            <FiMapPin /> Update My Location
          </button>
        </div>

        {/* Stats */}
        {stats && (
          <div className="stats-grid">
            <div className="stat-card purple">
              <div className="stat-card-icon"><FiPackage /></div>
              <div className="stat-card-value">{stats.total_deliveries}</div>
              <div className="stat-card-label">Total Deliveries</div>
            </div>
            <div className="stat-card green">
              <div className="stat-card-icon"><FiCheckCircle /></div>
              <div className="stat-card-value">{stats.completed_deliveries}</div>
              <div className="stat-card-label">Completed</div>
            </div>
            <div className="stat-card amber">
              <div className="stat-card-icon"><FiTruck /></div>
              <div className="stat-card-value">{stats.active_deliveries}</div>
              <div className="stat-card-label">Active</div>
            </div>
            <div className="stat-card blue">
              <div className="stat-card-icon"><FiDollarSign /></div>
              <div className="stat-card-value">₱{parseFloat(stats.total_earnings).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
              <div className="stat-card-label">Total Earnings</div>
            </div>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="category-chips mb-6">
          {['active', 'all', 'delivered', 'cancelled'].map(f => (
            <button
              key={f}
              className={`category-chip ${filter === f ? 'active' : ''}`}
              onClick={() => { setFilter(f); setPage(1); }}
            >
              {f.replace(/\b\w/g, l => l.toUpperCase())}
            </button>
          ))}
        </div>

        {/* Deliveries */}
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : deliveries.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📦</div>
            <h3>No deliveries found</h3>
            <p>You have no {filter} deliveries at the moment</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {deliveries.map(delivery => (
              <div key={delivery.id} className="card">
                <div className="flex justify-between items-center" style={{ flexWrap: 'wrap', gap: 16 }}>
                  <div>
                    <div className="font-bold" style={{ fontSize: '1.1rem', marginBottom: 4 }}>
                      {delivery.order_number}
                    </div>
                    <div className="text-sm text-muted">
                      Customer: {delivery.customer?.name} • {delivery.customer?.phone || 'No phone'}
                    </div>
                    <div className="text-sm text-muted mt-2">
                      📍 {delivery.shipping_address}
                    </div>
                  </div>
                  <StatusBadge status={delivery.status} />
                </div>

                {/* Items summary */}
                <div style={{ marginTop: 12, padding: '12px 0', borderTop: '1px solid var(--border)' }}>
                  <div className="text-sm text-muted mb-4">
                    {delivery.items?.map(item => `${item.product?.name} ×${item.quantity}`).join(', ')}
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-accent font-bold" style={{ fontSize: '1.1rem' }}>
                      ₱{parseFloat(delivery.total).toFixed(2)}
                    </span>
                    {nextStatusMap[delivery.status] && (
                      <button
                        className="btn btn-success btn-sm"
                        onClick={() => updateStatus(delivery.id, nextStatusMap[delivery.status])}
                      >
                        → {nextStatusMap[delivery.status].replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {pagination.last > 1 && (
              <div className="pagination">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                {Array.from({ length: pagination.last }, (_, i) => (
                  <button key={i + 1} className={page === i + 1 ? 'active' : ''} onClick={() => setPage(i + 1)}>{i + 1}</button>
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
