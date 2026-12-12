import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import AuthLayout from './layouts/AuthLayout'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import ProtectedRoute from './components/ProtectedRoute'
import AdminProtectedRoute from './components/AdminProtectedRoute'
import Toast from './components/Toast'
import PageContainer from './components/PageContainer'

// Route-level code splitting: the public landing bundle no longer ships the
// admin dashboard, checkout flow, or auth screens. Each is fetched on demand.
const Catalog = lazy(() => import('./pages/Catalog'))
const VehicleDetail = lazy(() => import('./pages/VehicleDetail'))
const Cart = lazy(() => import('./pages/Cart'))
const Checkout = lazy(() => import('./pages/Checkout'))
const OrderHistory = lazy(() => import('./pages/OrderHistory'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const GoogleCallback = lazy(() => import('./pages/GoogleCallback'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))

const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const VehicleManagement = lazy(() => import('./pages/admin/VehicleManagement'))
const PaymentVerification = lazy(() => import('./pages/admin/PaymentVerification'))
const PartialReturn = lazy(() => import('./pages/admin/PartialReturn'))
const AdminAddons = lazy(() => import('./pages/admin/Addons'))
const Handover = lazy(() => import('./pages/admin/Handover'))

function RouteFallback() {
  return (
    <PageContainer className="flex min-h-[50vh] items-center justify-center py-20">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-white border-t-transparent" />
        <p className="text-sm font-medium text-ink-muted">Memuat halaman...</p>
      </div>
    </PageContainer>
  )
}

function App() {
  return (
    <>
      <Toast />
      <Suspense fallback={<RouteFallback />}>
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
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route path="reset-password" element={<ResetPassword />} />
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
      </Suspense>
    </>
  )
}

export default App
