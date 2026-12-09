import { ShopProvider } from './ShopContext.jsx'
import Intro from './Intro.jsx'
import Header from './Header.jsx'
import Home from './Home.jsx'
import Footer from './Footer.jsx'
import ProductModal from './ProductModal.jsx'
import CartDrawer from './CartDrawer.jsx'
import WishlistDrawer from './WishlistDrawer.jsx'
import SearchPanel from './SearchPanel.jsx'
import Toast from './Toast.jsx'

function Storefront() {
  return (
    <>
      <Intro />
      <a className="skip-link" href="#new-arrivals">
        Skip to the collection
      </a>
      <Header />
      <main id="main">
        <Home />
      </main>
      <Footer />
      <SearchPanel />
      <ProductModal />
      <CartDrawer />
      <WishlistDrawer />
      <Toast />
    </>
  )
}

export default function App() {
  return (
    <ShopProvider>
      <Storefront />
    </ShopProvider>
  )
}
