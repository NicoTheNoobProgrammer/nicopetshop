import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Auth pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Customer pages
import HomePage from './pages/customer/HomePage';
import ProductsPage from './pages/customer/ProductsPage';
import ProductDetailPage from './pages/customer/ProductDetailPage';
import CartPage from './pages/customer/CartPage';
import OrdersPage from './pages/customer/OrdersPage';
import OrderTrackingPage from './pages/customer/OrderTrackingPage';

// Admin pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';

// Rider pages
import RiderDashboardPage from './pages/rider/RiderDashboardPage';

function AppContent() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="loading" style={{ minHeight: '100vh' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  const isAuthPage = ['/login', '/register'].includes(location.pathname);

  return (
    <div className="app-layout">
      {!isAuthPage && <Navbar />}

      <div style={isAuthPage ? {} : { paddingTop: 0 }}>
        <Routes>
          {/* Auth Routes */}
          <Route path="/login" element={
            user ? <Navigate to={user.role === 'admin' ? '/admin' : user.role === 'rider' ? '/rider' : '/'} /> : <LoginPage />
          } />
          <Route path="/register" element={
            user ? <Navigate to="/" /> : <RegisterPage />
          } />

          {/* Public / Customer Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:slug" element={<ProductDetailPage />} />

          <Route path="/cart" element={
            <ProtectedRoute roles={['customer']}><CartPage /></ProtectedRoute>
          } />
          <Route path="/orders" element={
            <ProtectedRoute roles={['customer']}><OrdersPage /></ProtectedRoute>
          } />
          <Route path="/orders/:id" element={
            <ProtectedRoute roles={['customer']}><OrderTrackingPage /></ProtectedRoute>
          } />

          {/* Admin Routes */}
          <Route path="/admin" element={
            <ProtectedRoute roles={['admin']}><AdminDashboardPage /></ProtectedRoute>
          } />
          <Route path="/admin/products" element={
            <ProtectedRoute roles={['admin']}><AdminProductsPage /></ProtectedRoute>
          } />
          <Route path="/admin/orders" element={
            <ProtectedRoute roles={['admin']}><AdminOrdersPage /></ProtectedRoute>
          } />

          {/* Rider Routes */}
          <Route path="/rider" element={
            <ProtectedRoute roles={['rider']}><RiderDashboardPage /></ProtectedRoute>
          } />

          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </div>
  );
}

export default function App() {
  return <AppContent />;
}
