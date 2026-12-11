import { Route, Routes } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import AuthLayout from './layouts/AuthLayout'
import Catalog from './pages/Catalog'
import Home from './pages/Home'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import Register from './pages/Register'
import GoogleCallback from './pages/GoogleCallback'
import VehicleDetail from './pages/VehicleDetail'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import OrderHistory from './pages/OrderHistory'
import ProtectedRoute from './components/ProtectedRoute'
import AdminProtectedRoute from './components/AdminProtectedRoute'
import Dashboard from './pages/admin/Dashboard'
import VehicleManagement from './pages/admin/VehicleManagement'
import PaymentVerification from './pages/admin/PaymentVerification'
import PartialReturn from './pages/admin/PartialReturn'
import AdminAddons from './pages/admin/Addons'
import Handover from './pages/admin/Handover'
import Toast from './components/Toast'

function App() {
  return (
    <>
      <Toast />
      <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="vehicles" element={<Catalog />} />
        <Route path="vehicles/:id" element={<VehicleDetail />} />
        
        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="cart" element={<Cart />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="rentals" element={<OrderHistory />} />
        </Route>
      </Route>
      
      {/* Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="auth/google/callback" element={<GoogleCallback />} />
      </Route>

      {/* Admin Routes */}
      <Route element={<AdminProtectedRoute />}>
        <Route path="admin" element={<Dashboard />} />
        <Route path="admin/vehicles" element={<VehicleManagement />} />
        <Route path="admin/handover" element={<Handover />} />
        <Route path="admin/payments" element={<PaymentVerification />} />
        <Route path="admin/returns" element={<PartialReturn />} />
        <Route path="admin/addons" element={<AdminAddons />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
    </>
  )
}

export default App

