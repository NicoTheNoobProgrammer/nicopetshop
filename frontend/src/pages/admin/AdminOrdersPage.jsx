import { useState, useEffect } from 'react';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../components/Toast';
import { FiSearch, FiEye, FiX } from 'react-icons/fi';

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const { showToast, ToastComponent } = useToast();

  // Detail modal
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/orders', { params: { page, search: search || undefined, status: statusFilter } });
      setOrders(res.data.data || []);
      setPagination({ current: res.data.current_page, last: res.data.last_page, total: res.data.total });
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchOrders(); }, [page, statusFilter]);

  const viewOrder = async (id) => {
    setDetailLoading(true);
    setSelectedOrder(null);
    try {
      const res = await api.get(`/admin/orders/${id}`);
      setSelectedOrder(res.data);
    } catch {}
    setDetailLoading(false);
  };

  const updateStatus = async (orderId, newStatus) => {
    try {
      await api.put(`/admin/orders/${orderId}/status`, { status: newStatus });
      showToast(`Order status updated to ${newStatus}`);
      fetchOrders();
      if (selectedOrder?.id === orderId) {
        viewOrder(orderId);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const statusOptions = ['all', 'pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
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
        <div className="page-header">
          <h1>Manage Orders</h1>
          <p>{pagination.total || 0} total orders</p>
        </div>

        {/* Filters */}
        <div className="search-bar">
          <form onSubmit={(e) => { e.preventDefault(); setPage(1); fetchOrders(); }} style={{ display: 'flex', flex: 1, gap: 12 }}>
            <input
              type="text"
              className="form-input"
              placeholder="Search by order number or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-primary"><FiSearch /></button>
          </form>
          <select className="form-select" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            {statusOptions.map(s => (
              <option key={s} value={s}>{s === 'all' ? 'All Statuses' : s.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</option>
            ))}
          </select>
        </div>

        {/* Orders Table */}
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : (
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Rider</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order.id}>
                    <td className="font-bold">{order.order_number}</td>
                    <td>{order.customer?.name}<br/><span className="text-muted text-sm">{order.customer?.email}</span></td>
                    <td>{order.items?.length}</td>
                    <td className="text-accent font-bold">₱{parseFloat(order.total).toFixed(2)}</td>
                    <td className="text-muted">{order.rider?.name || '—'}</td>
                    <td><StatusBadge status={order.status} /></td>
                    <td className="text-muted text-sm">{new Date(order.created_at).toLocaleDateString('en-PH')}</td>
                    <td>
                      <div className="flex gap-2">
                        <button className="btn btn-outline btn-sm" onClick={() => viewOrder(order.id)}>
                          <FiEye />
                        </button>
                        {nextStatusMap[order.status] && (
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => updateStatus(order.id, nextStatusMap[order.status])}
                            title={`Move to: ${nextStatusMap[order.status].replace(/_/g, ' ')}`}
                          >
                            → {nextStatusMap[order.status].replace(/_/g, ' ').split(' ').map(w => w[0].toUpperCase()).join('')}
                          </button>
                        )}
                        {!['delivered', 'cancelled'].includes(order.status) && (
                          <button className="btn btn-danger btn-sm" onClick={() => updateStatus(order.id, 'cancelled')}>
                            ✕
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.last > 1 && (
          <div className="pagination">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            {Array.from({ length: pagination.last }, (_, i) => (
              <button key={i + 1} className={page === i + 1 ? 'active' : ''} onClick={() => setPage(i + 1)}>{i + 1}</button>
            ))}
            <button disabled={page >= pagination.last} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}

        {/* Order Detail Modal */}
        {(selectedOrder || detailLoading) && (
          <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              {detailLoading ? (
                <div className="loading"><div className="spinner"></div></div>
              ) : selectedOrder && (
                <>
                  <div className="modal-header">
                    <h2>{selectedOrder.order_number}</h2>
                    <button className="modal-close" onClick={() => setSelectedOrder(null)}><FiX /></button>
                  </div>
                  <div className="flex justify-between items-center mb-4">
                    <StatusBadge status={selectedOrder.status} />
                    <span className="text-muted text-sm">{new Date(selectedOrder.created_at).toLocaleString('en-PH')}</span>
                  </div>

                  <div className="mb-6">
                    <h4 style={{ marginBottom: 8, fontWeight: 600 }}>Customer</h4>
                    <p>{selectedOrder.customer?.name} • {selectedOrder.customer?.email}</p>
                    <p className="text-muted text-sm">{selectedOrder.customer?.phone}</p>
                  </div>

                  <div className="mb-6">
                    <h4 style={{ marginBottom: 8, fontWeight: 600 }}>Shipping Address</h4>
                    <p className="text-muted">{selectedOrder.shipping_address}</p>
                    {selectedOrder.notes && <p className="text-muted text-sm">Note: {selectedOrder.notes}</p>}
                  </div>

                  <div className="mb-6">
                    <h4 style={{ marginBottom: 8, fontWeight: 600 }}>Items</h4>
                    {selectedOrder.items?.map(item => (
                      <div key={item.id} className="flex justify-between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                        <span>{item.product?.name} × {item.quantity}</span>
                        <span className="text-accent">₱{parseFloat(item.subtotal).toFixed(2)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between font-bold mt-4">
                      <span>Total</span>
                      <span className="text-accent">₱{parseFloat(selectedOrder.total).toFixed(2)}</span>
                    </div>
                  </div>

                  {selectedOrder.rider && (
                    <div className="mb-6">
                      <h4 style={{ marginBottom: 8, fontWeight: 600 }}>🏍️ Assigned Rider</h4>
                      <p>{selectedOrder.rider.name} • {selectedOrder.rider.phone}</p>
                    </div>
                  )}

                  {/* Status Actions */}
                  {nextStatusMap[selectedOrder.status] && (
                    <div className="flex gap-2">
                      <button
                        className="btn btn-success btn-block"
                        onClick={() => updateStatus(selectedOrder.id, nextStatusMap[selectedOrder.status])}
                      >
                        Move to: {nextStatusMap[selectedOrder.status].replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
