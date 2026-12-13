import { Outlet } from 'react-router-dom'
import { Header } from '../components/storefront/Header.jsx'
import { Footer } from '../components/storefront/Footer.jsx'

export function StorefrontLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-text-primary">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
