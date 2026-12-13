import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { CartProvider } from './context/CartContext.jsx'
import { ToastProvider } from './context/ToastContext.jsx'
import { StorefrontLayout } from './layouts/StorefrontLayout.jsx'
import { CustomerLayout } from './layouts/CustomerLayout.jsx'
import { AdminLayout } from './layouts/AdminLayout.jsx'
import { ProtectedRoute } from './routes/ProtectedRoute.jsx'
import { PageSkeleton } from './components/common/LoadingSkeleton.jsx'

import { HomePage } from './pages/public/HomePage.jsx'
import { CataloguePage } from './pages/public/CataloguePage.jsx'
import { ProductDetailPage } from './pages/public/ProductDetailPage.jsx'
import { TrackPage } from './pages/public/TrackPage.jsx'
import { NotFoundPage } from './pages/public/NotFoundPage.jsx'

import { LoginPage } from './pages/auth/LoginPage.jsx'
import { RegisterPage } from './pages/auth/RegisterPage.jsx'
import { VerifyEmailPage } from './pages/auth/VerifyEmailPage.jsx'
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage.jsx'
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage.jsx'

import { CartPage } from './pages/customer/CartPage.jsx'
import { CheckoutPage } from './pages/customer/CheckoutPage.jsx'
import { OrderConfirmationPage } from './pages/customer/OrderConfirmationPage.jsx'
import { AccountOverviewPage } from './pages/customer/AccountOverviewPage.jsx'
import { CustomerOrdersPage } from './pages/customer/CustomerOrdersPage.jsx'
import { CustomerOrderDetailPage } from './pages/customer/CustomerOrderDetailPage.jsx'

const AdminOverviewPage = lazy(() =>
  import('./pages/admin/AdminOverviewPage.jsx').then((m) => ({ default: m.AdminOverviewPage }))
)
const AdminProductsPage = lazy(() =>
  import('./pages/admin/AdminProductsPage.jsx').then((m) => ({ default: m.AdminProductsPage }))
)
const AdminProductFormPage = lazy(() =>
  import('./pages/admin/AdminProductFormPage.jsx').then((m) => ({ default: m.AdminProductFormPage }))
)
const AdminInventoryPage = lazy(() =>
  import('./pages/admin/AdminInventoryPage.jsx').then((m) => ({ default: m.AdminInventoryPage }))
)
const AdminOrdersPage = lazy(() =>
  import('./pages/admin/AdminOrdersPage.jsx').then((m) => ({ default: m.AdminOrdersPage }))
)
const AdminOrderDetailPage = lazy(() =>
  import('./pages/admin/AdminOrderDetailPage.jsx').then((m) => ({ default: m.AdminOrderDetailPage }))
)
const AdminShipmentsPage = lazy(() =>
  import('./pages/admin/AdminShipmentsPage.jsx').then((m) => ({ default: m.AdminShipmentsPage }))
)
const AdminShipmentDetailPage = lazy(() =>
  import('./pages/admin/AdminShipmentDetailPage.jsx').then((m) => ({
    default: m.AdminShipmentDetailPage,
  }))
)

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Suspense
              fallback={
                <div className="max-w-[1360px] mx-auto px-lg py-xl">
                  <PageSkeleton />
                </div>
              }
            >
              <Routes>
                {/* Public Storefront, Auth & Shopping */}
                <Route element={<StorefrontLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/products" element={<CataloguePage />} />
                  <Route path="/products/:slug" element={<ProductDetailPage />} />
                  <Route path="/track" element={<TrackPage />} />

                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/verify-email" element={<VerifyEmailPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />

                  <Route
                    path="/cart"
                    element={
                      <ProtectedRoute requiredRole="customer">
                        <CartPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/checkout"
                    element={
                      <ProtectedRoute requiredRole="customer">
                        <CheckoutPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/orders/:id/confirmation"
                    element={
                      <ProtectedRoute requiredRole="customer">
                        <OrderConfirmationPage />
                      </ProtectedRoute>
                    }
                  />
                </Route>

                {/* Customer Account */}
                <Route
                  path="/account"
                  element={
                    <ProtectedRoute requiredRole="customer">
                      <CustomerLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<AccountOverviewPage />} />
                  <Route path="orders" element={<CustomerOrdersPage />} />
                  <Route path="orders/:id" element={<CustomerOrderDetailPage />} />
                </Route>

                {/* Administrator Operations */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<AdminOverviewPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="products/new" element={<AdminProductFormPage />} />
                  <Route path="products/:id/edit" element={<AdminProductFormPage />} />
                  <Route path="inventory" element={<AdminInventoryPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="orders/:id" element={<AdminOrderDetailPage />} />
                  <Route path="shipments" element={<AdminShipmentsPage />} />
                  <Route path="shipments/:id" element={<AdminShipmentDetailPage />} />
                </Route>

                {/* 404 Catch-all */}
                <Route element={<StorefrontLayout />}>
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </Suspense>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
