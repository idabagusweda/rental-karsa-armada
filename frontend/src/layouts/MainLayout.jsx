import { Outlet, useLocation } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import ScrollToHash from '../components/ScrollToHash'

function MainLayout() {
  const location = useLocation()
  const isHome = location.pathname === '/'

  return (
    <div className="min-h-dvh flex flex-col bg-black font-sans text-white selection:bg-white selection:text-black">
      <ScrollToHash />
      <Navbar />
      
      <main className={`flex-1 w-full ${!isHome ? 'pb-24 pt-6 md:pt-8' : 'pb-0'}`}>
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}

export default MainLayout
