import { useState, useEffect } from 'react';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { FiPackage, FiDollarSign, FiShoppingBag, FiUsers, FiTruck } from 'react-icons/fi';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/dashboard')
      .then(res => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="main-content"><div className="loading"><div className="spinner"></div></div></div>;
  if (!data) return null;

  const { stats, orders_by_status, recent_orders, daily_sales, top_products, monthly_revenue } = data;

  return (
    <div className="main-content">
      <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>
        <div className="page-header">
          <h1>Admin Dashboard</h1>
          <p>Monitor your store performance</p>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card purple">
            <div className="stat-card-icon"><FiPackage /></div>
            <div className="stat-card-value">{stats.total_orders}</div>
            <div className="stat-card-label">Total Orders</div>
          </div>
          <div className="stat-card amber">
            <div className="stat-card-icon"><FiDollarSign /></div>
            <div className="stat-card-value">₱{parseFloat(stats.total_revenue).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
            <div className="stat-card-label">Total Revenue</div>
          </div>
          <div className="stat-card green">
            <div className="stat-card-icon"><FiShoppingBag /></div>
            <div className="stat-card-value">{stats.total_products}</div>
            <div className="stat-card-label">Products</div>
          </div>
          <div className="stat-card blue">
            <div className="stat-card-icon"><FiUsers /></div>
            <div className="stat-card-value">{stats.total_customers}</div>
            <div className="stat-card-label">Customers</div>
          </div>
          <div className="stat-card red">
            <div className="stat-card-icon"><FiTruck /></div>
            <div className="stat-card-value">{stats.total_riders}</div>
            <div className="stat-card-label">Riders</div>
          </div>
        </div>

        {/* Charts */}
        <div className="dashboard-grid mb-6">
          <div className="chart-card">
            <h3>Daily Sales (Last 30 Days)</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={daily_sales}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" tick={{ fill: '#B2B2D0', fontSize: 11 }} tickFormatter={(d) => new Date(d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })} />
                <YAxis tick={{ fill: '#B2B2D0', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: '#1A1A3E', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff' }}
                  formatter={(value) => [`₱${parseFloat(value).toLocaleString()}`, 'Revenue']}
                />
                <Bar dataKey="revenue" fill="#6C5CE7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-card">
            <h3>Monthly Revenue</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthly_revenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" tick={{ fill: '#B2B2D0', fontSize: 11 }} tickFormatter={(m) => ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m] || m} />
                <YAxis tick={{ fill: '#B2B2D0', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#1A1A3E', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff' }} formatter={(value) => [`₱${parseFloat(value).toLocaleString()}`, 'Revenue']} />
                <Line type="monotone" dataKey="revenue" stroke="#FDCB6E" strokeWidth={3} dot={{ fill: '#FDCB6E', r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Orders by Status & Top Products */}
        <div className="dashboard-grid">
          <div className="card">
            <h3 style={{ marginBottom: 20, fontWeight: 700 }}>Orders by Status</h3>
            {Object.entries(orders_by_status).map(([status, count]) => (
              <div key={status} className="flex justify-between items-center" style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <StatusBadge status={status} />
                <span className="font-bold">{count}</span>
              </div>
            ))}
          </div>
          <div className="card">
            <h3 style={{ marginBottom: 20, fontWeight: 700 }}>Top Selling Products</h3>
            {top_products?.map((product, idx) => (
              <div key={product.id} className="flex justify-between items-center" style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div className="flex items-center gap-3">
                  <span style={{
                    width: 28, height: 28, borderRadius: '50%', background: 'var(--gradient-primary)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700,
                  }}>
                    {idx + 1}
                  </span>
                  <span>{product.name}</span>
                </div>
                <span className="text-accent font-bold">{product.total_sold || 0} sold</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Orders */}
        <div className="card mt-6">
          <h3 style={{ marginBottom: 20, fontWeight: 700 }}>Recent Orders</h3>
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Total</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recent_orders?.map(order => (
                  <tr key={order.id}>
                    <td className="font-bold">{order.order_number}</td>
                    <td>{order.customer?.name}</td>
                    <td><StatusBadge status={order.status} /></td>
                    <td className="text-accent font-bold">₱{parseFloat(order.total).toFixed(2)}</td>
                    <td className="text-muted">{new Date(order.created_at).toLocaleDateString('en-PH')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
