import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../components/Toast';
import { FiArrowLeft, FiXCircle } from 'react-icons/fi';

// Fix leaflet default icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const riderIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

export default function OrderTrackingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast, ToastComponent } = useToast();
  const [order, setOrder] = useState(null);
  const [trackingData, setTrackingData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchOrder = async () => {
    try {
      const [orderRes, trackingRes] = await Promise.all([
        api.get(`/orders/${id}`),
        api.get(`/orders/${id}/tracking`),
      ]);
      setOrder(orderRes.data);
      setTrackingData(trackingRes.data);
    } catch {
      navigate('/orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
    // Poll for updates every 15 seconds
    const interval = setInterval(fetchOrder, 15000);
    return () => clearInterval(interval);
  }, [id]);

  const cancelOrder = async () => {
    if (!confirm('Are you sure you want to cancel this order?')) return;
    try {
      await api.put(`/orders/${id}/cancel`);
      showToast('Order cancelled');
      fetchOrder();
    } catch (err) {
      showToast(err.response?.data?.message || 'Cannot cancel', 'error');
    }
  };

  if (loading) return <div className="main-content"><div className="loading"><div className="spinner"></div></div></div>;
  if (!order) return null;

  const statusSteps = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered'];
  const currentStepIdx = statusSteps.indexOf(order.status);

  // Get rider location from tracking data
  const riderLat = trackingData?.rider?.latitude;
  const riderLng = trackingData?.rider?.longitude;
  const hasRiderLocation = riderLat && riderLng;

  // Get delivery location from tracking entries (last known)
  const lastLocationEntry = [...(order.tracking || [])].reverse().find(t => t.latitude && t.longitude);

  return (
    <div className="main-content">
      {ToastComponent}
      <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>
        <button onClick={() => navigate('/orders')} className="btn btn-outline btn-sm mb-6">
          <FiArrowLeft /> Back to Orders
        </button>

        <div className="flex justify-between items-center mb-6" style={{ flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>{order.order_number}</h1>
            <p className="text-muted text-sm">
              Placed on {new Date(order.created_at).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <StatusBadge status={order.status} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          {/* Left Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Status Timeline */}
            <div className="card">
              <h3 style={{ marginBottom: 20, fontWeight: 700 }}>Order Progress</h3>
              {order.status === 'cancelled' ? (
                <div style={{ textAlign: 'center', padding: 24 }}>
                  <div style={{ fontSize: '3rem', marginBottom: 12 }}>❌</div>
                  <h4 style={{ color: 'var(--danger)' }}>Order Cancelled</h4>
                </div>
              ) : (
                <div className="order-timeline">
                  {statusSteps.map((step, idx) => (
                    <div key={step} className="timeline-item">
                      <div className={`timeline-dot ${idx < currentStepIdx ? 'completed' : idx === currentStepIdx ? 'active' : ''}`}></div>
                      <div className="timeline-content">
                        <h4 style={{ color: idx <= currentStepIdx ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                          {step.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </h4>
                        {order.tracking?.filter(t => {
                          const map = { pending: 'pending', confirmed: 'confirmed', preparing: 'preparing', out_for_delivery: 'in_transit', delivered: 'delivered' };
                          return t.status === map[step];
                        }).map(t => (
                          <p key={t.id}>
                            {t.description} — {new Date(t.created_at).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Cancel button */}
            {['pending', 'confirmed'].includes(order.status) && (
              <button onClick={cancelOrder} className="btn btn-danger btn-block">
                <FiXCircle /> Cancel Order
              </button>
            )}
          </div>

          {/* Right Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Rider & Map */}
            {order.rider && (
              <div className="card">
                <h3 style={{ marginBottom: 16, fontWeight: 700 }}>🏍️ Delivery Rider</h3>
                <div className="flex items-center gap-3 mb-4">
                  <div style={{
                    width: 48, height: 48, borderRadius: '50%', background: 'var(--gradient-primary)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 700,
                  }}>
                    {order.rider.name?.[0]}
                  </div>
                  <div>
                    <div className="font-bold">{order.rider.name}</div>
                    <div className="text-sm text-muted">{order.rider.phone || 'No phone'}</div>
                  </div>
                </div>

                {(hasRiderLocation || lastLocationEntry) && (
                  <div className="map-container">
                    <MapContainer
                      center={[
                        hasRiderLocation ? riderLat : lastLocationEntry.latitude,
                        hasRiderLocation ? riderLng : lastLocationEntry.longitude,
                      ]}
                      zoom={14}
                      style={{ width: '100%', height: '100%' }}
                      scrollWheelZoom={false}
                    >
                      <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      {hasRiderLocation && (
                        <Marker position={[riderLat, riderLng]} icon={riderIcon}>
                          <Popup>🏍️ {order.rider.name} (Rider)</Popup>
                        </Marker>
                      )}
                      {order.shipping_lat && order.shipping_lng && (
                        <Marker position={[order.shipping_lat, order.shipping_lng]}>
                          <Popup>📍 Delivery Address</Popup>
                        </Marker>
                      )}
                    </MapContainer>
                  </div>
                )}
              </div>
            )}

            {/* Order Items */}
            <div className="card">
              <h3 style={{ marginBottom: 16, fontWeight: 700 }}>Items</h3>
              {order.items?.map(item => (
                <div key={item.id} className="flex items-center gap-3" style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{
                    width: 50, height: 50, borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-secondary)', flexShrink: 0, overflow: 'hidden',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {item.product?.image_url ? (
                      <img src={item.product.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <span>📦</span>
                    )}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="font-bold text-sm">{item.product?.name}</div>
                    <div className="text-muted text-sm">x{item.quantity} · ₱{parseFloat(item.price).toFixed(2)}</div>
                  </div>
                  <div className="font-bold text-accent">₱{parseFloat(item.subtotal).toFixed(2)}</div>
                </div>
              ))}
              <div style={{ paddingTop: 16 }}>
                <div className="flex justify-between text-sm mb-4">
                  <span className="text-muted">Subtotal</span>
                  <span>₱{parseFloat(order.subtotal).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm mb-4">
                  <span className="text-muted">Delivery Fee</span>
                  <span>₱{parseFloat(order.delivery_fee).toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                  <span>Total</span>
                  <span style={{ color: 'var(--accent)', fontSize: '1.1rem' }}>₱{parseFloat(order.total).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Shipping Info */}
            <div className="card">
              <h3 style={{ marginBottom: 12, fontWeight: 700 }}>📍 Shipping Address</h3>
              <p className="text-muted">{order.shipping_address}</p>
              {order.notes && (
                <p className="text-muted text-sm mt-2">Note: {order.notes}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
