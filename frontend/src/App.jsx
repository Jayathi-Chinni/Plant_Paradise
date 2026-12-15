import React, { useEffect, useState, createContext, useContext } from 'react'
import {
  Routes,
  Route,
  Link,
  NavLink,
  useNavigate,
  useParams,
  useLocation,
  Navigate
} from 'react-router-dom'

import {
  apiFetch,
  saveTokens,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  getErrorMessage
} from './api'

const AuthContext = createContext(null)
const useAuth = () => useContext(AuthContext)


// ========================================
// HEADER
// ========================================

function Header() {
  const { user, logout, cart } = useAuth()

  const navClass = ({ isActive }) =>
    isActive ? 'nav-link active' : 'nav-link'

  const cartCount = cart?.total_items || 0

  return (
    <header>
      <Link className="brand" to="/">🌿 PlantParadise</Link>

      <nav>
        {user?.user_type === 'seller' ? (
          <>
            <NavLink className={navClass} to="/seller" end>
              Dashboard
            </NavLink>

            <NavLink className={navClass} to="/products">
              Plants
            </NavLink>

            <NavLink className={navClass} to="/seller/products">
              My Products
            </NavLink>

            <NavLink className={navClass} to="/seller/orders">
              Seller Orders
            </NavLink>
          </>
        ) : (
          <>
            <NavLink className={navClass} to="/products">
              Plants
            </NavLink>

            <NavLink className={navClass} to="/plant-care">
              Plant Care
            </NavLink>

            <NavLink className={navClass} to="/compare">
              Compare
            </NavLink>

            {user?.user_type === 'customer' && (
              <NavLink className={navClass} to="/wishlist">
                Wishlist
              </NavLink>
            )}

            {user && (
              <>
                <NavLink className={navClass} to="/cart">
                  Cart {cartCount > 0 && `(${cartCount})`}
                </NavLink>

                <NavLink className={navClass} to="/orders">
                  My Orders
                </NavLink>
              </>
            )}
          </>
        )}
      </nav>

      <div>
        {user ? (
          <>
            <span className="muted">Hi, {user.username}</span>

            <button className="small secondary" onClick={logout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <NavLink className={navClass} to="/login">
              Login
            </NavLink>

            <NavLink className="button small" to="/register">
              Register
            </NavLink>
          </>
        )}
      </div>
    </header>
  )
}


// ========================================
// PROTECTED ROUTES
// ========================================

function Protected({ children, seller = false, customer = false }) {
  const { user, authLoading } = useAuth()
  const location = useLocation()

  if (authLoading) {
    return (
      <main className="container">
        <p>Checking your account...</p>
      </main>
    )
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname + location.search
        }}
      />
    )
  }

  if (seller && user.user_type !== 'seller') {
    return <Navigate to="/" replace />
  }

  if (customer && user.user_type !== 'customer') {
    return <Navigate to={user.user_type === 'seller' ? '/seller' : '/'} replace />
  }

  return children
}


// ========================================
// HOME
// ========================================

function Home() {
  const {
    user,
    cart,
    addToCart,
    updateCartQuantity
  } = useAuth()

  const navigate = useNavigate()
  const location = useLocation()

  const [products, setProducts] = useState([])
  const [rarePlants, setRarePlants] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyProduct, setBusyProduct] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadHomeProducts() {
      setLoading(true)

      const response = await apiFetch('/api/products/')

      if (cancelled) return

      if (response.ok) {
        const productList = Array.isArray(response.data)
          ? response.data
          : response.data.results || []

        const normalProducts = productList.filter(
          product => !product.is_rare
        )

        setProducts(normalProducts.slice(0, 8))
      } else {
        setProducts([])
      }

      if (user) {
        const rareResponse = await apiFetch(
          '/api/products/?is_rare=true'
        )

        if (!cancelled && rareResponse.ok) {
          const rareList = Array.isArray(rareResponse.data)
            ? rareResponse.data
            : rareResponse.data.results || []

          setRarePlants(rareList.slice(0, 4))
        } else if (!cancelled) {
          setRarePlants([])
        }
      } else {
        setRarePlants([])
      }

      if (!cancelled) {
        setLoading(false)
      }
    }

    loadHomeProducts()

    return () => {
      cancelled = true
    }
  }, [user])

  function getCartItem(productId) {
    return cart?.items?.find(
      item => Number(item.product) === Number(productId)
    )
  }

  async function handleAdd(id) {
    if (!user) {
      navigate('/login', {
        state: {
          from: location.pathname + location.search
        }
      })
      return
    }

    if (user.user_type !== 'customer') return

    setBusyProduct(id)
    setMessage('')

    const success = await addToCart(id)

    setMessage(
      success
        ? 'Plant added to your cart!'
        : 'Unable to add this plant. Please try again.'
    )

    setBusyProduct(null)
  }

  async function handleQuantityChange(item, quantity) {
    setBusyProduct(item.product)

    const success = await updateCartQuantity(
      item.id,
      quantity
    )

    if (!success) {
      setMessage('Unable to update cart quantity.')
    } else {
      setMessage('')
    }

    setBusyProduct(null)
  }

  const categories = [
    {
      name: 'Indoor Plants',
      subtitle: 'Bring the outdoors in',
      image: 'https://images.unsplash.com/photo-1501004318641-b39e6451bec6?w=700'
    },
    {
      name: 'Flowering Plants',
      subtitle: 'A little colour for every day',
      image: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=700'
    },
    {
      name: 'Succulents & Cacti',
      subtitle: 'Small plants, beautiful details',
      image: 'https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?w=700'
    },
    {
      name: 'Outdoor Plants',
      subtitle: 'Make your garden flourish',
      image: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=700'
    }
  ]

  return (
    <main className="lux-home">

      {/* HERO */}

      <section className="lux-hero">

        <div className="lux-hero-copy">
          <span className="lux-eyebrow">
            {user?.user_type === 'seller'
              ? 'A PLACE TO GROW YOUR BUSINESS'
              : 'A MORE BEAUTIFUL WAY TO LIVE'}
          </span>

          <h1>
            {user?.user_type === 'seller'
              ? <>Let your green<br /><em>business bloom.</em></>
              : <>Bring home<br /><em>a little nature.</em></>}
          </h1>

          <p>
            {user?.user_type === 'seller'
              ? 'Showcase your collection, manage your plants and grow your presence with PlantParadise.'
              : 'Thoughtfully explore a collection of beautiful plants and find the perfect green companions for your space.'}
          </p>

          <div className="lux-hero-actions">
            <Link to="/products" className="lux-primary-button">
              Explore the collection <span>↗</span>
            </Link>

            {user?.user_type === 'seller' && (
              <Link
                to="/seller/products/new"
                className="lux-text-link"
              >
                Add a new plant →
              </Link>
            )}
          </div>

          {user && (
            <span className="lux-welcome">
              Welcome back, {user.username}.
            </span>
          )}

          <div className="lux-hero-note">
            <span className="lux-note-line"></span>
            <span>Grow green. Live beautifully.</span>
          </div>
        </div>

        <div className="lux-hero-visual">
          <img
            src="https://plus.unsplash.com/premium_photo-1683134285765-87d4d565efa1?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
            alt="Beautiful indoor greenery in a calm living space"
          />

          <div className="lux-image-caption">
            <span>THE ART OF GREEN LIVING</span>
            <strong>A little nature goes a long way.</strong>
          </div>
        </div>

      </section>


      {user?.user_type === 'customer' && (
        <section className="customer-welcome-panel">
          <div className="customer-welcome-icon">✿</div>
          <div className="customer-welcome-copy">
            <span className="lux-eyebrow">A LITTLE GREEN HELLO</span>
            <h2>Welcome back, {user.username}.</h2>
            <p>Your next favourite plant is waiting. Pick up where you left off or check on your recent orders.</p>
          </div>
          <div className="customer-welcome-actions">
            <Link to="/products" className="button">Explore plants</Link>
            <Link to="/orders" className="welcome-secondary-link">My orders →</Link>
          </div>
        </section>
      )}

      {/* SERVICE HIGHLIGHTS */}

      <section className="lux-highlights">

        <div>
          <span>01</span>
          <p>Explore a curated plant collection</p>
        </div>

        <div>
          <span>02</span>
          <p>Find greenery for every space</p>
        </div>

        <div>
          <span>03</span>
          <p>Discover your next favourite plant</p>
        </div>

      </section>


      {/* FEATURED PLANTS */}

      <section className="lux-section">

        <div className="lux-section-heading">
          <div>
            <span className="lux-eyebrow">A FEW FAVOURITES</span>
            <h2>Meet your next <em>green companion.</em></h2>
            <p>
              Explore some of the plants in our collection.
            </p>
          </div>

          <Link to="/products" className="lux-view-link">
            View all plants <span>↗</span>
          </Link>
        </div>

        {message && (
          <p className="notice">{message}</p>
        )}

        {loading ? (
          <p className="lux-empty">Loading our collection...</p>
        ) : products.length === 0 ? (
          <p className="lux-empty">
            No plants are available at the moment.
          </p>
        ) : (

          <div className="lux-product-grid">

            {products.map(plant => {
              const cartItem = getCartItem(plant.id)
              const quantity = cartItem?.quantity || 0
              const isBusy = busyProduct === plant.id

              return (
                <article className="lux-product-card" key={plant.id}>

                  <Link
                    to={`/products/${plant.id}`}
                    className="lux-product-image"
                  >
                    <img
                      src={plant.imageUrl}
                      alt={plant.title}
                    />

                    <span className="lux-product-category">
                      {plant.category}
                    </span>
                  </Link>

                  <div className="lux-product-info">

                    <span className="lux-product-brand">
                      {plant.brand}
                    </span>

                    <h3>
                      <Link to={`/products/${plant.id}`}>
                        {plant.title}
                      </Link>
                    </h3>

                    <div className="product-quick-actions">
                      <WishlistButton productId={plant.id} />
                      <CompareButton productId={plant.id} />
                    </div>

                    <div className="lux-product-rating">
                      <span>★</span>
                      {Number(plant.rating).toFixed(1)}
                      <small>({plant.total_reviews} reviews)</small>
                    </div>

                    <div className="lux-product-bottom">

                      <strong>
                        ₹{Number(plant.price).toLocaleString('en-IN')}
                      </strong>

                      {user?.user_type === 'seller' ? (

                        Number(plant.seller?.id ?? plant.seller) === Number(user.id) ? (
                          <Link
                            to={`/seller/products/${plant.id}/edit`}
                            className="lux-card-action seller-manage-action"
                          >
                            Manage plant →
                          </Link>
                        ) : (
                          <span className="seller-catalog-note">PlantParadise collection</span>
                        )

                      ) : cartItem ? (

                        <div className="lux-quantity-control">

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuantityChange(
                                cartItem,
                                quantity - 1
                              )
                            }
                          >
                            −
                          </button>

                          <span>{quantity}</span>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuantityChange(
                                cartItem,
                                quantity + 1
                              )
                            }
                          >
                            +
                          </button>

                        </div>

                      ) : (

                        <button
                          type="button"
                          className="lux-card-action"
                          disabled={
                            isBusy ||
                            plant.availability !== 'In Stock' ||
                            user?.user_type === 'seller'
                          }
                          onClick={() => handleAdd(plant.id)}
                        >
                          {isBusy
                            ? 'Adding...'
                            : plant.availability !== 'In Stock'
                              ? 'Out of stock'
                              : 'Add to cart +'}
                        </button>

                      )}

                    </div>
                  </div>
                </article>
              )
            })}

          </div>
        )}

      </section>


      {/* CATEGORIES */}

      <section className="lux-category-section">

        <div className="lux-centered-heading">
          <span className="lux-eyebrow">FIND YOUR KIND OF GREEN</span>
          <h2>Explore by <em>nature.</em></h2>
          <p>
            Different plants, different personalities. Find the ones
            that feel like home.
          </p>
        </div>

        <div className="lux-category-grid">

          {categories.map((category, index) => (
            <Link
              to={`/products?category=${encodeURIComponent(category.name)}`}
              className="lux-category-card"
              key={category.name}
              style={{
                backgroundImage:
                  `linear-gradient(to top, rgba(18, 35, 22, .72), rgba(18, 35, 22, .04)), url("${category.image}")`
              }}
            >
              <span className="lux-category-number">
                0{index + 1}
              </span>

              <div>
                <h3>{category.name}</h3>
                <p>{category.subtitle}</p>
                <span className="lux-category-arrow">Explore ↗</span>
              </div>
            </Link>
          ))}

        </div>

      </section>


      {/* RARE SPECIES */}

      {user && rarePlants.length > 0 ? (

        <section className="lux-section lux-rare-section">

          <div className="lux-section-heading">
            <div>
              <span className="lux-eyebrow">EXCLUSIVE TO MEMBERS</span>
              <h2>Something <em>extraordinary.</em></h2>
              <p>
                Explore the special Rare Species collection.
              </p>
            </div>
          </div>

          <div className="lux-product-grid">

            {rarePlants.map(plant => (
              <article className="lux-product-card" key={plant.id}>

                <Link
                  to={`/products/${plant.id}`}
                  className="lux-product-image"
                >
                  <img src={plant.imageUrl} alt={plant.title} />

                  <span className="lux-product-category">
                    Members only
                  </span>
                </Link>

                <div className="lux-product-info">
                  <span className="lux-product-brand">
                    {plant.brand}
                  </span>

                  <h3>
                    <Link to={`/products/${plant.id}`}>
                      {plant.title}
                    </Link>
                  </h3>

                  <div className="product-quick-actions">
                    <WishlistButton productId={plant.id} />
                    <CompareButton productId={plant.id} />
                  </div>

                  <div className="lux-product-bottom">
                    <strong>
                      ₹{Number(plant.price).toLocaleString('en-IN')}
                    </strong>

                    <Link
                      to={`/products/${plant.id}`}
                      className="lux-card-action"
                    >
                      Discover →
                    </Link>
                  </div>
                </div>
              </article>
            ))}

          </div>

        </section>

      ) : !user ? (

        <section className="lux-rare-promo">

          <div>
            <span className="lux-eyebrow">A PRIVATE COLLECTION</span>
            <h2>For those who love the <em>uncommon.</em></h2>
            <p>
              Some plants deserve a little extra attention.
              Log in to explore our exclusive Rare Species collection.
            </p>
          </div>

          <Link to="/login" className="lux-light-button">
            Unlock the collection ↗
          </Link>

        </section>

      ) : null}


      {/* SEASONAL / CURATED COLLECTIONS */}

      {/* <section className="lux-section seasonal-collections">
        <div className="lux-centered-heading">
          <span className="lux-eyebrow">A COLLECTION FOR EVERY MOOD</span>
          <h2>Find your <em>kind of green.</em></h2>
          <p>Explore hand-picked categories and discover plants that suit your space.</p>
        </div>
        <div className="seasonal-collection-grid">
          <Link to="/products?category=Indoor%20Plants" className="seasonal-collection-card">
            <span>01 / CALM CORNERS</span><h3>Indoor favourites</h3><p>Bring a softer, greener feel to your home.</p><b>Explore collection ↗</b>
          </Link>
          <Link to="/products?category=Flowering%20Plants" className="seasonal-collection-card">
            <span>02 / COLOURFUL LIVING</span><h3>Flowering plants</h3><p>Add natural colour to your everyday spaces.</p><b>Explore collection ↗</b>
          </Link>
          <Link to="/products?category=Succulents%20%26%20Cacti" className="seasonal-collection-card">
            <span>03 / EASY GREEN</span><h3>Succulents & cacti</h3><p>Small, characterful plants for bright spots.</p><b>Explore collection ↗</b>
          </Link>
        </div>
      </section> */}

      {/* LIFESTYLE BANNER */}

      <section className="lux-story">

        <div className="lux-story-image">
          <img
            src="https://plus.unsplash.com/premium_photo-1682094776766-199fd54814b5?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
            alt="A thoughtfully styled home interior"
          />
        </div>

        <div className="lux-story-copy">
          <span className="lux-eyebrow">MAKE SPACE FOR GREEN</span>
          <h2>A calmer space.<br /><em>A greener home.</em></h2>

          <p>
            A beautiful plant can become the detail that makes
            a room feel more personal. Find one that belongs in yours.
          </p>

          <Link to="/products" className="lux-story-link">
            Find your plant <span>↗</span>
          </Link>
        </div>

      </section>


      {/* FINAL CALL TO ACTION */}

      <section className="lux-final-cta">

        <span className="lux-eyebrow">YOUR GREEN JOURNEY STARTS HERE</span>

        <h2>Let life grow <em>a little greener.</em></h2>

        <p>
          Explore the PlantParadise collection and find something
          beautiful for your space.
        </p>

        <Link to="/products" className="lux-primary-button">
          Shop all plants <span>↗</span>
        </Link>

      </section>

    </main>
  )
}


// ========================================
// PRODUCTS
// ========================================

function Products() {
  const location = useLocation()
  const navigate = useNavigate()

  const initialCategory =
    new URLSearchParams(location.search).get('category') || ''

  const [data, setData] = useState({ results: [] })
  const [rarePlants, setRarePlants] = useState([])

  // Draft filter values
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState(initialCategory)
  const [ordering, setOrdering] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [rating, setRating] = useState('')

  // Filters currently applied
  const [appliedFilters, setAppliedFilters] = useState({
    search: '',
    category: initialCategory,
    ordering: '',
    minPrice: '',
    maxPrice: '',
    rating: ''
  })

  const [msg, setMsg] = useState('')
  const [busyProduct, setBusyProduct] = useState(null)
  const [loading, setLoading] = useState(true)

  const {
    user,
    cart,
    addToCart,
    updateCartQuantity
  } = useAuth()

  // Load products only when applied filters change.
  useEffect(() => {
    let cancelled = false

    async function load() {
      if (
        appliedFilters.minPrice !== '' &&
        appliedFilters.maxPrice !== '' &&
        Number(appliedFilters.minPrice) >
          Number(appliedFilters.maxPrice)
      ) {
        setMsg('Minimum price cannot be greater than maximum price.')
        setLoading(false)
        return
      }

      setLoading(true)

      const q = new URLSearchParams()
      q.set('page_size', '15')

      if (appliedFilters.search) {
        q.set('search', appliedFilters.search)
      }

      if (appliedFilters.category) {
        q.set('category', appliedFilters.category)
      }

      if (appliedFilters.ordering) {
        q.set('ordering', appliedFilters.ordering)
      }

      if (appliedFilters.minPrice !== '') {
        q.set('min_price', appliedFilters.minPrice)
      }

      if (appliedFilters.maxPrice !== '') {
        q.set('max_price', appliedFilters.maxPrice)
      }

      if (appliedFilters.rating) {
        q.set('rating', appliedFilters.rating)
      }

      const r = await apiFetch('/api/products/?' + q.toString())

      if (cancelled) return

      if (r.ok) {
        const resultData = Array.isArray(r.data)
          ? { results: r.data, count: r.data.length }
          : r.data

        setData(resultData)
        setMsg('')
      } else {
        setMsg(getErrorMessage(r.data))
      }

      setLoading(false)
    }

    load()

    return () => {
      cancelled = true
    }
  }, [appliedFilters])

  // Load Rare Species separately for logged-in users.
  useEffect(() => {
    let cancelled = false

    async function loadRarePlants() {
      if (!user) {
        setRarePlants([])
        return
      }

      const r = await apiFetch('/api/products/?is_rare=true')

      if (cancelled) return

      if (r.ok) {
        const result = Array.isArray(r.data)
          ? r.data
          : r.data.results || []

        setRarePlants(result)
      } else {
        setRarePlants([])
      }
    }

    loadRarePlants()

    return () => {
      cancelled = true
    }
  }, [user])

  function applyFilters() {
    setAppliedFilters({
      search: search.trim(),
      category,
      ordering,
      minPrice,
      maxPrice,
      rating
    })
  }

  function resetFilters() {
    setSearch('')
    setCategory('')
    setOrdering('')
    setMinPrice('')
    setMaxPrice('')
    setRating('')

    setAppliedFilters({
      search: '',
      category: '',
      ordering: '',
      minPrice: '',
      maxPrice: '',
      rating: ''
    })
  }

  function getCartItem(productId) {
    return cart?.items?.find(
      item => Number(item.product) === Number(productId)
    )
  }

  async function add(id) {
    if (!user) {
      navigate('/login', {
        state: {
          from: location.pathname + location.search
        }
      })
      return
    }

    if (user.user_type === 'seller') {
      setMsg('Seller accounts cannot add plants to the cart.')
      return
    }

    setBusyProduct(id)
    setMsg('')

    const success = await addToCart(id)

    setMsg(
      success
        ? 'Plant added to cart successfully!'
        : 'Unable to add this plant to your cart.'
    )

    setBusyProduct(null)
  }

  async function changeQuantity(item, quantity) {
    setBusyProduct(item.product)

    const success = await updateCartQuantity(item.id, quantity)

    if (!success) {
      setMsg('Unable to update cart quantity.')
    } else {
      setMsg('')
    }

    setBusyProduct(null)
  }

  async function changePage(url) {
    if (!url) return

    const parsedUrl = new URL(url, window.location.origin)
    const path = parsedUrl.pathname + parsedUrl.search

    const r = await apiFetch(path)

    if (r.ok) {
      setData(r.data)
      document.getElementById('all-plants')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      setMsg(getErrorMessage(r.data))
    }
  }

  return (
    <main className="container">

      <div className="pagehead">
        <div>
          <span className="eyebrow">THE COLLECTION</span>
          <h1>Plants for every space</h1>
        </div>
      </div>

      {/* RARE SPECIES */}

      {user && rarePlants.length > 0 && (
        <section className="rare-section">

          <div className="pagehead">
            <div>
              <span className="eyebrow">EXCLUSIVE COLLECTION</span>
              <h2>Rare Species</h2>
              <p className="muted">
                Discover our exclusive collection of rare plants.
              </p>
            </div>
          </div>

          <div className="grid">
            {rarePlants.map(plant => (
              <article className="product" key={plant.id}>

                <Link to={`/products/${plant.id}`}>
                  <img src={plant.imageUrl} alt={plant.title} />
                </Link>

                <div className="productbody">
                  <small>
                    {plant.brand} · {plant.category}
                  </small>

                  <h3>
                    <Link
                      className="product-title-link"
                      to={`/products/${plant.id}`}
                    >
                      {plant.title}
                    </Link>
                  </h3>

                  <span className="member-badge">
                    Members Only
                  </span>

                  <p className="muted">
                    {plant.sunlight} · {plant.pot_size} inch pot
                  </p>

                  <strong>
                    ₹{Number(plant.price).toLocaleString('en-IN')}
                  </strong>
                </div>

              </article>
            ))}
          </div>
        </section>
      )}

      {/* FILTERS */}

      <div className="filters" id="all-plants">

        <input
          placeholder="Search plants or brands..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && applyFilters()}
        />

        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
        >
          <option value="">All categories</option>

          {[
            'Indoor Plants',
            'Outdoor Plants',
            'Succulents & Cacti',
            'Flowering Plants',
            'Aquatic Plants'
          ].map(x => (
            <option key={x} value={x}>
              {x}
            </option>
          ))}
        </select>

        <select
          value={ordering}
          onChange={e => setOrdering(e.target.value)}
        >
          <option value="">Featured</option>
          <option value="price">Price: low to high</option>
          <option value="-price">Price: high to low</option>
        </select>

        <input
          type="number"
          min="0"
          placeholder="Minimum price ₹"
          value={minPrice}
          onChange={e => setMinPrice(e.target.value)}
        />

        <input
          type="number"
          min="0"
          placeholder="Maximum price ₹"
          value={maxPrice}
          onChange={e => setMaxPrice(e.target.value)}
        />

        <select
          value={rating}
          onChange={e => setRating(e.target.value)}
        >
          <option value="">All ratings</option>
          <option value="3">3 stars & above</option>
          <option value="4">4 stars & above</option>
          <option value="4.5">4.5 stars & above</option>
        </select>

        <button onClick={applyFilters}>
          Apply Filters
        </button>

        <button
          type="button"
          className="secondary"
          onClick={resetFilters}
        >
          Reset
        </button>

      </div>

      {msg && <p className="notice">{msg}</p>}

      {/* PRODUCTS */}

      {loading ? (
        <p>Loading plants...</p>
      ) : (data.results || []).length === 0 ? (
        <p>No plants found. Try changing your filters.</p>
      ) : (

        <div className="grid">

          {data.results.map(p => {
            const cartItem = getCartItem(p.id)
            const quantity = cartItem?.quantity || 0
            const isBusy = busyProduct === p.id

            return (
              <article className="product" key={p.id}>

                <Link to={`/products/${p.id}`}>
                  <img src={p.imageUrl} alt={p.title} />
                </Link>

                <div className="productbody">

                  <small>
                    {p.brand} · {p.category}
                  </small>

                  <h3>
                    <Link
                      className="product-title-link"
                      to={`/products/${p.id}`}
                    >
                      {p.title}
                    </Link>
                  </h3>

                  <div className="product-quick-actions">
                    <WishlistButton productId={p.id} />
                    <CompareButton productId={p.id} />
                  </div>

                  {p.is_rare && (
                    <span className="member-badge">
                      Members Only
                    </span>
                  )}

                  <p className="muted">
                    {p.sunlight} · {p.pot_size} inch pot
                  </p>

                  <p>
                    ⭐ {Number(p.rating).toFixed(1)}
                    {' '}({p.total_reviews} reviews)
                  </p>

                  <div className="productfoot">

                    <strong>
                      ₹{Number(p.price).toLocaleString('en-IN')}
                    </strong>

                    {user?.user_type === 'seller' ? (

                      Number(p.seller?.id ?? p.seller) === Number(user.id) ? (
                        <Link
                          className="button small seller-manage-button"
                          to={`/seller/products/${p.id}/edit`}
                        >
                          Manage plant ↗
                        </Link>
                      ) : (
                        <span className="seller-catalog-note">Other seller</span>
                      )

                    ) : cartItem ? (

                      <div className="quantity-control">

                        <button
                          className="small secondary"
                          disabled={isBusy}
                          onClick={() =>
                            changeQuantity(cartItem, quantity - 1)
                          }
                        >
                          −
                        </button>

                        <span>{quantity}</span>

                        <button
                          className="small secondary"
                          disabled={isBusy}
                          onClick={() =>
                            changeQuantity(cartItem, quantity + 1)
                          }
                        >
                          +
                        </button>

                      </div>

                    ) : (

                      <button
                        className="small"
                        disabled={
                          isBusy || p.availability !== 'In Stock'
                        }
                        onClick={() => add(p.id)}
                      >
                        {isBusy
                          ? 'Adding...'
                          : p.availability !== 'In Stock'
                            ? 'Out of stock'
                            : 'Add to cart'}
                      </button>

                    )}

                  </div>
                </div>

              </article>
            )
          })}

        </div>
      )}

      {/* PAGINATION */}

      <div className="pagination">

        <button
          disabled={!data.previous}
          onClick={() => changePage(data.previous)}
        >
          Previous
        </button>

        <span>
          {data.count || 0} plants
        </span>

        <button
          disabled={!data.next}
          onClick={() => changePage(data.next)}
        >
          Next
        </button>

      </div>

    </main>
  )
}


// ========================================
// PRODUCT DETAILS
// ========================================

function ProductDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()

  const {
    user,
    cart,
    addToCart,
    updateCartQuantity
  } = useAuth()

  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])

  const [selectedQuantity, setSelectedQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [updatingCart, setUpdatingCart] = useState(false)

  const [error, setError] = useState('')
  const [cartError, setCartError] = useState('')

  const cartItem = cart?.items?.find(
    item => Number(item.product) === Number(id)
  )

  const cartQuantity = cartItem?.quantity || 0

  useEffect(() => {
    let cancelled = false

    async function loadProduct() {
      setLoading(true)
      setError('')
      setProduct(null)
      setRelated([])
      setSelectedQuantity(1)
      setCartError('')

      const r = await apiFetch(`/api/products/${id}/`)

      if (cancelled) return

      if (!r.ok) {
        setError(
          r.status === 401
            ? 'Please log in to view this plant.'
            : getErrorMessage(r.data)
        )
        setLoading(false)
        return
      }

      setProduct(r.data)
      setLoading(false)

      const relatedResponse = await apiFetch(
        `/api/products/?category=${encodeURIComponent(r.data.category)}`
      )

      if (cancelled) return

      if (relatedResponse.ok) {
        const products = Array.isArray(relatedResponse.data)
          ? relatedResponse.data
          : relatedResponse.data.results || []

        setRelated(
          products.filter(
            item => Number(item.id) !== Number(r.data.id)
          )
        )
      }
    }

    loadProduct()

    return () => {
      cancelled = true
    }
  }, [id])

  async function handleAddToCart() {
    if (!user) {
      navigate('/login', {
        state: {
          from: location.pathname + location.search
        }
      })
      return
    }

    if (user.user_type === 'seller') return

    if (product.availability !== 'In Stock') return

    setAdding(true)
    setCartError('')

    const success = await addToCart(
      product.id,
      selectedQuantity
    )

    if (!success) {
      setCartError('Unable to add this plant. Please try again.')
    }

    setAdding(false)
  }

  async function handleCartQuantityChange(newQuantity) {
    if (!cartItem || updatingCart) return

    setUpdatingCart(true)
    setCartError('')

    const success = await updateCartQuantity(
      cartItem.id,
      newQuantity
    )

    if (!success) {
      setCartError('Unable to update your cart. Please try again.')
    }

    setUpdatingCart(false)
  }

  if (loading) {
    return (
      <main className="container">
        <p>Loading plant details...</p>
      </main>
    )
  }

  if (error || !product) {
    return (
      <main className="container">
        <div className="product-error">
          <h2>Unable to display this plant</h2>
          <p>{error || 'Plant not found.'}</p>

          {!user && (
            <Link
              className="button"
              to="/login"
              state={{
                from: location.pathname + location.search
              }}
            >
              Login
            </Link>
          )}

          <Link className="back-link" to="/products">
            ← Back to plants
          </Link>
        </div>
      </main>
    )
  }

  const isOutOfStock = product.availability !== 'In Stock'

  return (
    <main className="container">

      <div className="product-details-breadcrumb">
        <Link to="/products">Plants</Link>
        {' / '}
        <span>{product.title}</span>
      </div>

      <Link className="back-link" to="/products">
        ← Back to plants
      </Link>

      <section className="product-details">

        <div className="product-details-image">
          <img
            src={product.imageUrl}
            alt={product.title}
          />
        </div>

        <div className="product-details-info">

          <span className="eyebrow">
            {product.category}
          </span>

          {product.is_rare && (
            <span className="member-badge">
              Members Only
            </span>
          )}

          <h1>{product.title}</h1>

          <p className="muted">
            By {product.brand}
          </p>

          <div className="product-detail-rating">
            ⭐ {Number(product.rating).toFixed(1)}
            {' '}({product.total_reviews} reviews)
          </div>

          <h2>
            ₹{Number(product.price).toLocaleString('en-IN')}
          </h2>

          <p className="product-availability">
            Availability:{' '}
            <strong
              className={
                isOutOfStock ? 'out-of-stock' : 'in-stock'
              }
            >
              {product.availability}
            </strong>
          </p>

          <div className="product-specifications">

            <div>
              <span>Sunlight</span>
              <strong>{product.sunlight}</strong>
            </div>

            <div>
              <span>Pot Size</span>
              <strong>{product.pot_size} inches</strong>
            </div>

            <div>
              <span>Category</span>
              <strong>{product.category}</strong>
            </div>

          </div>

          <div className="product-description">
            <h3>About this plant</h3>

            <p>
              {product.description ||
                'No description available for this plant.'}
            </p>
          </div>

          {/* SELLER VIEW */}

          {user?.user_type === 'seller' ? (

            Number(product.seller?.id ?? product.seller) === Number(user.id) ? (
              <Link
                className="button seller-manage-button product-detail-manage"
                to={`/seller/products/${product.id}/edit`}
              >
                Manage this plant ↗
              </Link>
            ) : (
              <p className="muted seller-preview-note">You are viewing a plant listed by another seller.</p>
            )

          ) : isOutOfStock ? (

            <button
              className="button product-add-button"
              disabled
            >
              Out of Stock
            </button>

          ) : !user ? (

            <div className="product-cart-actions">
              <button
                type="button"
                className="button product-add-button"
                onClick={handleAddToCart}
              >
                Login to Add to Cart
              </button>

              <p className="muted">
                Please log in to purchase this plant.
              </p>
            </div>

          ) : cartItem ? (

            <div className="product-cart-actions">

              <div className="cart-added-heading">
                <span className="cart-check">✓</span>
                <strong>Added to your cart</strong>
              </div>

              <p className="muted cart-quantity-label">
                Quantity
              </p>

              <div className="cart-stepper">

                <button
                  type="button"
                  className="cart-stepper-button"
                  disabled={updatingCart}
                  onClick={() =>
                    handleCartQuantityChange(cartQuantity - 1)
                  }
                  aria-label="Decrease quantity"
                >
                  −
                </button>

                <span className="cart-stepper-value">
                  {updatingCart ? '...' : cartQuantity}
                </span>

                <button
                  type="button"
                  className="cart-stepper-button"
                  disabled={updatingCart}
                  onClick={() =>
                    handleCartQuantityChange(cartQuantity + 1)
                  }
                  aria-label="Increase quantity"
                >
                  +
                </button>

              </div>

              <Link
                to="/cart"
                className="button view-cart-button"
              >
                View Cart →
              </Link>

              <button
                type="button"
                className="remove-cart-button"
                disabled={updatingCart}
                onClick={() => handleCartQuantityChange(0)}
              >
                Remove from cart
              </button>

            </div>

          ) : (

            <div className="product-cart-actions">

              <p className="cart-quantity-label">
                Select Quantity
              </p>

              <div className="cart-stepper">

                <button
                  type="button"
                  className="cart-stepper-button"
                  disabled={selectedQuantity <= 1 || adding}
                  onClick={() =>
                    setSelectedQuantity(q => Math.max(1, q - 1))
                  }
                  aria-label="Decrease selected quantity"
                >
                  −
                </button>

                <span className="cart-stepper-value">
                  {selectedQuantity}
                </span>

                <button
                  type="button"
                  className="cart-stepper-button"
                  disabled={adding}
                  onClick={() =>
                    setSelectedQuantity(q => q + 1)
                  }
                  aria-label="Increase selected quantity"
                >
                  +
                </button>

              </div>

              <button
                type="button"
                className="button product-add-button"
                disabled={adding}
                onClick={handleAddToCart}
              >
                {adding
                  ? 'Adding to Cart...'
                  : 'Add to Cart'}
              </button>

            </div>
          )}

          {cartError && (
            <p className="error">{cartError}</p>
          )}

        </div>

      </section>

      <section className="plant-care-inline panel">
        <div>
          <span className="eyebrow">A LITTLE CARE GOES A LONG WAY</span>
          <h2>Care notes for {product.title}</h2>
          <p><strong>Light:</strong> {product.sunlight}. Place the plant where it receives suitable natural light.</p>
          <p><strong>Watering:</strong> Check the top layer of soil before watering. Water only when it begins to feel dry; avoid leaving the pot waterlogged.</p>
          <p><strong>Pot:</strong> {product.pot_size} inch pot. Ensure the pot has drainage.</p>
          <Link to="/plant-care" className="lux-text-link">Explore the plant care guide →</Link>
        </div>
        <div className="product-quick-actions">
          <WishlistButton productId={product.id} />
          <CompareButton productId={product.id} />
        </div>
      </section>

      <ProductReviews
        productId={product.id}
        onReviewSaved={async () => {
          const refreshed = await apiFetch(`/api/products/${product.id}/`)
          if (refreshed.ok) setProduct(refreshed.data)
        }}
      />

      {/* RELATED PRODUCTS */}

      {related.length > 0 && (
        <section className="related-section">

          <div className="pagehead">
            <div>
              <span className="eyebrow">YOU MAY ALSO LIKE</span>
              <h2>Related Plants</h2>
            </div>
          </div>

          <div className="grid">

            {related.slice(0, 4).map(item => (
              <Link
                className="product related-product"
                to={`/products/${item.id}`}
                key={item.id}
              >

                <img
                  src={item.imageUrl}
                  alt={item.title}
                />

                <div className="productbody">

                  <small>
                    {item.brand} · {item.category}
                  </small>

                  <h3>{item.title}</h3>

                  <p>
                    ⭐ {Number(item.rating).toFixed(1)}
                  </p>

                  <strong>
                    ₹{Number(item.price).toLocaleString('en-IN')}
                  </strong>

                </div>

              </Link>
            ))}

          </div>

        </section>
      )}

    </main>
  )
}


// ========================================
// LOGIN
// ========================================

function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const { refreshUser } = useAuth()
  const nav = useNavigate()
  const location = useLocation()

  async function submit(e) {
    e.preventDefault()
    setError('')

    const r = await apiFetch('/api/token/', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    })

    if (!r.ok) {
      setError(getErrorMessage(r.data))
      return
    }

    saveTokens(r.data)

    const loggedInUser = await refreshUser()

    if (!loggedInUser) {
      setError('Login succeeded, but we could not load your account. Please try again.')
      return
    }

    // Never reuse a customer-only URL when a seller logs in on the same browser.
    if (loggedInUser.user_type === 'seller') {
      nav('/seller', { replace: true })
      return
    }

    const requestedDestination = location.state?.from || '/'
    const customerPaths = ['/cart', '/checkout', '/orders', '/wishlist']
    const safeCustomerDestination = customerPaths.some(path =>
      requestedDestination === path || requestedDestination.startsWith(`${path}/`)
    )

    nav(safeCustomerDestination ? requestedDestination : '/', { replace: true })
  }

  return (
    <AuthForm
      title="Welcome back"
      onSubmit={submit}
      error={error}
    >
      <input
        placeholder="Username"
        value={username}
        onChange={e => setUsername(e.target.value)}
        required
      />

      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={e => setPassword(e.target.value)}
        required
      />

      <button className="button">
        Login
      </button>

      <p className="auth-switch">
        Don't have an account?{' '}
        <Link to="/register">Register here</Link>
      </p>

    </AuthForm>
  )
}


// ========================================
// REGISTER
// ========================================

function Register() {
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    user_type: 'customer'
  })

  const [error, setError] = useState('')
  const nav = useNavigate()

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function submit(e) {
    e.preventDefault()
    setError('')

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match')
      return
    }

    const { confirmPassword, ...payload } = form

    const r = await apiFetch('/api/users/register/', {
      method: 'POST',
      body: JSON.stringify(payload)
    })

    if (!r.ok) {
      setError(getErrorMessage(r.data))
      return
    }

    nav('/login')
  }

  return (
    <AuthForm
      title="Create your account"
      onSubmit={submit}
      error={error}
    >

      <input
        name="username"
        placeholder="Username"
        value={form.username}
        onChange={change}
        required
      />

      <input
        name="email"
        type="email"
        placeholder="Email"
        value={form.email}
        onChange={change}
      />

      <input
        name="password"
        type="password"
        placeholder="Password"
        value={form.password}
        onChange={change}
        required
      />

      <input
        name="confirmPassword"
        type="password"
        placeholder="Confirm password"
        value={form.confirmPassword}
        onChange={change}
        required
      />

      <select
        name="user_type"
        value={form.user_type}
        onChange={change}
      >
        <option value="customer">Customer</option>
        <option value="seller">Seller</option>
      </select>

      <button className="button">
        Register
      </button>

      <p className="auth-switch">
        Already have an account?{' '}
        <Link to="/login">Login here</Link>
      </p>

    </AuthForm>
  )
}


// ========================================
// AUTH FORM
// ========================================

function AuthForm({ title, onSubmit, error, children }) {
  return (
    <main className="auth">
      <form className="panel" onSubmit={onSubmit}>

        <span className="eyebrow">PLANTPARADISE</span>

        <h1>{title}</h1>

        {error && <p className="error">{error}</p>}

        {children}

      </form>
    </main>
  )
}


// ========================================
// CART
// ========================================

function Cart() {
  const {
    cart,
    refreshCart,
    updateCartQuantity,
    removeCartItem
  } = useAuth()

  const [msg, setMsg] = useState('')
  const [busyItem, setBusyItem] = useState(null)

  useEffect(() => {
    refreshCart()
  }, [])

  async function update(id, quantity) {
    setBusyItem(id)

    const success = await updateCartQuantity(id, quantity)

    if (!success) {
      setMsg('Unable to update cart quantity.')
    } else {
      setMsg('')
    }

    setBusyItem(null)
  }

  async function remove(id) {
    setBusyItem(id)

    const success = await removeCartItem(id)

    if (!success) {
      setMsg('Unable to remove this product.')
    } else {
      setMsg('')
    }

    setBusyItem(null)
  }

  return (
    <main className="container">

      <h1>Your cart</h1>

      {msg && <p className="error">{msg}</p>}

      {!cart?.items?.length ? (
        <p>
          Your cart is empty.{' '}
          <Link to="/products">Explore plants</Link>
        </p>
      ) : (
        <>
          <div className="panel">

            {cart.items.map(i => (
              <div className="cartrow" key={i.id}>

                <img
                  src={i.product_image}
                  alt={i.product_title}
                />

                <div className="grow">

                  <b>{i.product_title}</b>

                  <p className="muted">
                    {i.product_brand} · ₹{i.product_price}
                  </p>

                  <button
                    className="small secondary"
                    disabled={busyItem === i.id}
                    onClick={() => update(i.id, i.quantity - 1)}
                  >
                    −
                  </button>

                  {' '}{i.quantity}{' '}

                  <button
                    className="small secondary"
                    disabled={busyItem === i.id}
                    onClick={() => update(i.id, i.quantity + 1)}
                  >
                    +
                  </button>

                  {' '}

                  <button
                    className="small danger"
                    disabled={busyItem === i.id}
                    onClick={() => remove(i.id)}
                  >
                    Remove
                  </button>

                </div>

                <b>
                  ₹{(Number(i.product_price) * i.quantity).toFixed(2)}
                </b>

              </div>
            ))}

          </div>

          <h2>
            Total: ₹{Number(cart.total_price).toFixed(2)}
          </h2>

          <Link className="button" to="/checkout">
            Proceed to checkout
          </Link>

        </>
      )}

    </main>
  )
}


// ========================================
// CHECKOUT
// ========================================


function Checkout() {
  const nav = useNavigate()
  const [error, setError] = useState('')
  const [loadingAddress, setLoadingAddress] = useState(true)
  const [savedAddress, setSavedAddress] = useState(null)
  const [addressChoice, setAddressChoice] = useState('new')
  const [saveAddress, setSaveAddress] = useState(true)
  const [editingSavedAddress, setEditingSavedAddress] = useState(false)

  const { refreshCart, showToast } = useAuth()

  const emptyAddress = {
    full_name: '',
    phone: '',
    address: '',
    city: '',
    state: 'Telangana',
    pincode: ''
  }

  const [address, setAddress] = useState(emptyAddress)
  const [payment, setPayment] = useState('COD')
  const [drop, setDrop] = useState('HAND_TO_ME')
  const [placing, setPlacing] = useState(false)

  const requiredFields = [
    'full_name',
    'phone',
    'address',
    'city',
    'state',
    'pincode'
  ]

  useEffect(() => {
    let active = true

    async function loadSavedAddress() {
      try {
        const response = await apiFetch('/api/orders/saved-address/')

        if (!active) return

        const data = response.data

        const hasValidAddress =
          response.ok &&
          data &&
          typeof data === 'object' &&
          !Array.isArray(data) &&
          requiredFields.every(
            field =>
              typeof data[field] === 'string' &&
              data[field].trim() !== ''
          )

        if (hasValidAddress) {
          setSavedAddress(data)
          setAddress(data)
          setAddressChoice('saved')
        } else {
          setSavedAddress(null)
          setAddress(emptyAddress)
          setAddressChoice('new')
        }
      } catch (err) {
        if (!active) return

        setSavedAddress(null)
        setAddress(emptyAddress)
        setAddressChoice('new')
      } finally {
        if (active) {
          setLoadingAddress(false)
        }
      }
    }

    loadSavedAddress()

    return () => {
      active = false
    }
  }, [])

  function change(e) {
    setAddress(current => ({
      ...current,
      [e.target.name]: e.target.value
    }))
  }

  function chooseAddress(choice) {
    setAddressChoice(choice)
    setEditingSavedAddress(false)

    if (choice === 'saved' && savedAddress) {
      setAddress(savedAddress)
    }

    if (choice === 'new') {
      setAddress(emptyAddress)
    }
  }

  async function submit(e) {
    e.preventDefault()
    setError('')

    setPlacing(true)

    try {
      const r = await apiFetch('/api/orders/checkout/', {
        method: 'POST',
        body: JSON.stringify({
          payment_method: payment,
          drop_off: drop,
          address,
          save_address:
            editingSavedAddress ||
            (addressChoice === 'new' && saveAddress)
        })
      })

      if (!r.ok) {
        setError(getErrorMessage(r.data))
        setPlacing(false)
        return
      }

      if (editingSavedAddress) {
        showToast(
          'Your saved delivery address has been updated.',
          'success'
        )
      } else if (addressChoice === 'new' && saveAddress) {
        showToast(
          'Your delivery address has been saved for future orders.',
          'success'
        )
      }

      await refreshCart()
      nav(`/orders/${r.data.id}`)
    } catch (err) {
      setError('Something went wrong while placing your order. Please try again.')
      setPlacing(false)
    }
  }

  const addressFields = [
    ['full_name', 'Full name'],
    ['phone', 'Phone number'],
    ['address', 'House / Street address'],
    ['city', 'City'],
    ['state', 'State'],
    ['pincode', 'PIN code']
  ]

  return (
    <main className="container checkout-page">
      <div className="checkout-heading">
        <span className="eyebrow">ONE LAST STEP</span>
        <h1>Delivery details</h1>
        <p className="muted">
          Let's get your new green companions safely home.
        </p>
      </div>

      {loadingAddress ? (
        <div className="panel">
          Checking your saved delivery address...
        </div>
      ) : (
        <form className="checkout-layout" onSubmit={submit}>
          <section className="panel checkout-address-panel">
            <h2>Where should we deliver?</h2>

            {savedAddress && (
              <div className="address-choice-grid">
                <button
                  type="button"
                  className={`address-choice ${
                    addressChoice === 'saved' ? 'selected' : ''
                  }`}
                  onClick={() => chooseAddress('saved')}
                >
                  <span className="address-choice-icon">⌂</span>
                  <strong>Use saved address</strong>
                  <small>
                    {savedAddress.full_name} · {savedAddress.city},{' '}
                    {savedAddress.state} - {savedAddress.pincode}
                  </small>
                  <span className="address-choice-check">
                    {addressChoice === 'saved' ? '✓ Selected' : 'Choose'}
                  </span>
                </button>

                <button
                  type="button"
                  className={`address-choice ${
                    addressChoice === 'new' ? 'selected' : ''
                  }`}
                  onClick={() => chooseAddress('new')}
                >
                  <span className="address-choice-icon">＋</span>
                  <strong>Deliver to a new address</strong>
                  <small>Enter another delivery location.</small>
                  <span className="address-choice-check">
                    {addressChoice === 'new' ? '✓ Selected' : 'Choose'}
                  </span>
                </button>
              </div>
            )}

            {addressChoice === 'saved' &&
              savedAddress &&
              !editingSavedAddress && (
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => {
                    setAddress(savedAddress)
                    setEditingSavedAddress(true)
                  }}
                >
                  Edit saved address
                </button>
              )}

            {(addressChoice === 'new' ||
              !savedAddress ||
              editingSavedAddress) && (
              <div className="checkout-address-fields">
                {addressFields.map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <input
                      name={key}
                      value={address[key] || ''}
                      onChange={change}
                      required
                    />
                  </label>
                ))}

                {addressChoice === 'new' && (
                  <label className="save-address-option">
                    <input
                      type="checkbox"
                      checked={saveAddress}
                      onChange={e => setSaveAddress(e.target.checked)}
                    />
                    Save this address for my next order
                  </label>
                )}

                {editingSavedAddress && (
                  <p className="muted">
                    Your updated details will replace your saved delivery
                    address when you place this order.
                  </p>
                )}
              </div>
            )}

            {addressChoice === 'saved' &&
              savedAddress &&
              !editingSavedAddress && (
                <div className="saved-address-preview">
                  <strong>{savedAddress.full_name}</strong>
                  <p>
                    {savedAddress.address}, {savedAddress.city},{' '}
                    {savedAddress.state} - {savedAddress.pincode}
                  </p>
                  <span>☎ {savedAddress.phone}</span>
                </div>
              )}
          </section>

          <aside className="panel checkout-options-panel">
            <h2>Delivery preferences</h2>

            <label>
              Payment method
              <select
                value={payment}
                onChange={e => setPayment(e.target.value)}
              >
                <option value="COD">Cash on delivery</option>
                <option value="CARD">Card (demo only)</option>
              </select>
            </label>

            <label>
              Drop-off choice
              <select
                value={drop}
                onChange={e => setDrop(e.target.value)}
              >
                <option value="HAND_TO_ME">Hand it to me</option>
                <option value="LEAVE_AT_DOOR">Leave at the door</option>
              </select>
            </label>

            {error && <p className="error">{error}</p>}

            <p className="checkout-safe-note">
              🌿 Your order address is saved with this order, so future
              profile changes won't alter past deliveries.
            </p>

            <button
              className="button checkout-place-button"
              disabled={placing || loadingAddress}
            >
              {placing
                ? 'Placing your order...'
                : 'Place order securely →'}
            </button>
          </aside>
        </form>
      )}
    </main>
  )
}


// ========================================
// CUSTOMER ORDERS
// ========================================

function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    apiFetch('/api/orders/').then(r => {
      if (r.ok) setOrders(r.data)
      else setError(getErrorMessage(r.data))
    }).finally(() => setLoading(false))
  }, [])

  return (
    <main className="container customer-orders-page">
      <div className="orders-page-heading">
        <div>
          <span className="eyebrow">YOUR GREEN JOURNEY</span>
          <h1>My orders</h1>
          <p className="muted">Every plant has a journey. Follow yours here.</p>
        </div>
        <Link to="/products" className="button">Find another plant ↗</Link>
      </div>

      {error && <p className="error">{error}</p>}
      {loading ? <div className="empty-state">Loading your orders...</div> :
        orders.length === 0 ? (
          <div className="orders-empty-state">
            <span>🌱</span><h2>Your plant story starts here.</h2>
            <p>You haven't placed an order yet. Explore the collection and find a green companion.</p>
            <Link to="/products" className="button">Explore plants</Link>
          </div>
        ) : (
          <div className="customer-orders-list">
            {orders.map(o => (
              <Link className="customer-order-card" to={`/orders/${o.id}`} key={o.id}>
                <div className="customer-order-topline">
                  <div><span className="order-card-kicker">ORDER NUMBER</span><strong>{o.order_number}</strong></div>
                  <span className={`order-status ${o.status}`}>{o.status}</span>
                </div>
                <div className="customer-order-meta">
                  <span>Placed {new Date(o.created_at).toLocaleDateString()}</span>
                  <span>{o.items?.length || 0} {o.items?.length === 1 ? 'plant' : 'plants'}</span>
                  <strong>₹{Number(o.total).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                </div>
                <OrderTrackingTimeline status={o.status} />
                <div className="customer-order-footer"><span>View order details</span><b>View order ↗</b></div>
              </Link>
            ))}
          </div>
        )}
    </main>
  )
}

// ========================================
// ORDER DETAIL
// ========================================

function OrderDetail() {
  const { id } = useParams()
  const { showToast } = useAuth()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [cancelling, setCancelling] = useState(false)

  async function load() {
    const r = await apiFetch(`/api/orders/${id}/`)
    if (r.ok) {
      setOrder(r.data)
      setError('')
    } else {
      setError(getErrorMessage(r.data))
    }
    setLoading(false)
  }

  useEffect(() => {
    setLoading(true)
    load()
  }, [id])

  async function cancel() {
    if (cancelling || !window.confirm('Are you sure you want to cancel this order?')) return
    setCancelling(true)
    setError('')
    try {
      const r = await apiFetch(`/api/orders/${id}/cancel/`, { method: 'POST' })
      if (!r.ok) {
        setError(getErrorMessage(r.data))
        return
      }
      setOrder(r.data)
      showToast('Your order has been cancelled.', 'success')
    } catch (e) {
      setError('Unable to cancel this order. Please try again.')
    } finally {
      setCancelling(false)
    }
  }

  return (
    <main className="container">
      <h1>Order details</h1>
      {error && <p className="error">{error}</p>}
      {loading && <p>Loading order details...</p>}
      {order && (
        <div className="panel">
          <h2>{order.order_number}</h2>
          <p>Status: <b>{order.status}</b></p>
          <p>Payment: {order.payment_method} · Drop-off: {order.drop_off}</p>
          <p>Deliver to: {order.full_name}, {order.address}, {order.city}, {order.state} - {order.pincode}</p>
          <OrderTrackingTimeline status={order.status} />
          {order.items.map(i => (
            <div className="cartrow" key={i.id}>
              <span>{i.product_title} × {i.quantity}</span>
              <span>{i.status}</span>
              <b>₹{Number(i.unit_price) * i.quantity}</b>
            </div>
          ))}
          <h3>Total ₹{Number(order.total).toFixed(2)}</h3>
          {order.status === 'placed' && (
            <button className="danger" onClick={cancel} disabled={cancelling}>
              {cancelling ? 'Cancelling...' : 'Cancel order'}
            </button>
          )}
        </div>
      )}
    </main>
  )
}


// ========================================
// SELLER DASHBOARD
// ========================================

function Seller() {
  const [dash, setDash] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    apiFetch('/api/seller/dashboard/').then(r => {
      if (r.ok) setDash(r.data)
      else setError(getErrorMessage(r.data))
    })
  }, [])

  const daily = dash?.last_seven_days || []
  const maxSales = Math.max(1, ...daily.map(day => Number(day.sales) || 0))
  const pendingOrders = dash?.pending_orders ?? dash?.pending_items ?? 0

  return (
    <main className="container seller-dashboard-page">
      <section className="seller-dashboard-hero">
        <div>
          <span className="eyebrow">YOUR PLANTPARADISE STORE</span>
          <h1>Let's help your business <em>bloom.</em></h1>
          <p>Here's what's happening with your plants and orders today.</p>
          <div className="seller-dashboard-actions">
            <Link className="button" to="/seller/products/new">＋ Add a plant</Link>
            <Link className="seller-dashboard-light-link" to="/products">Browse all plants ↗</Link>
          </div>
        </div>
        <div className="pending-orders-feature">
          <span>ORDERS NEEDING ATTENTION</span>
          <strong>{dash ? pendingOrders : '—'}</strong>
          <p>{pendingOrders === 1 ? 'order is' : 'orders are'} waiting for the next step.</p>
          <Link to="/seller/orders">Manage orders →</Link>
        </div>
      </section>

      {error && <p className="error">{error}</p>}

      <section className="seller-metric-grid">
        {[
          { label: 'My plants', value: dash?.total_products, icon: '✿', note: 'In your collection' },
          { label: 'Total orders', value: dash?.total_orders, icon: '▤', note: 'Orders containing your plants' },
          { label: 'Total sales', value: dash ? `₹${Number(dash.total_sales || 0).toLocaleString('en-IN')}` : '—', icon: '↗', note: 'Sales value to date' },
          { label: 'Pending items', value: dash?.pending_items, icon: '◷', note: 'Items yet to be delivered' }
        ].map(metric => (
          <article className="seller-metric-card" key={metric.label}>
            <span className="seller-metric-icon">{metric.icon}</span>
            <span className="seller-metric-label">{metric.label}</span>
            <strong>{metric.value ?? '—'}</strong>
            <small>{metric.note}</small>
          </article>
        ))}
      </section>

      <section className="seller-dashboard-columns">
        <article className="seller-dashboard-panel sales-chart-panel">
          <div className="seller-panel-heading"><div><span className="eyebrow">A WEEK AT A GLANCE</span><h2>Sales activity</h2></div><span className="seller-panel-chip">Last 7 days</span></div>
          {daily.length ? (
            <div className="seller-sales-chart">
              {daily.map(day => (
                <div className="seller-sales-column" key={day.date} title={`${day.date}: ₹${day.sales}`}>
                  <strong>₹{Number(day.sales).toLocaleString('en-IN')}</strong>
                  <div className="seller-sales-bar-track"><span style={{ height: `${Math.max(5, (Number(day.sales) / maxSales) * 100)}%` }} /></div>
                  <small>{new Date(`${day.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' })}</small>
                </div>
              ))}
            </div>
          ) : <p className="muted">Sales activity will appear here as orders come in.</p>}
        </article>

        <article className="seller-dashboard-panel">
          <div className="seller-panel-heading"><div><span className="eyebrow">CUSTOMER FAVOURITES</span><h2>Top plants</h2></div></div>
          {dash?.top_plants?.length ? <div className="seller-top-plants">{dash.top_plants.map((plant, index) => <div key={plant.product_title}><span>{String(index + 1).padStart(2, '0')}</span><b>{plant.product_title}</b><strong>{plant.units} sold</strong></div>)}</div> : <p className="muted">Your best-selling plants will appear here.</p>}
        </article>
      </section>

      <section className="seller-dashboard-panel seller-status-panel">
        <div className="seller-panel-heading"><div><span className="eyebrow">FULFILMENT OVERVIEW</span><h2>Items by order status</h2></div><Link to="/seller/orders" className="seller-dashboard-light-link">Open seller orders →</Link></div>
        <div className="seller-status-summary">
          {(dash?.items_by_status || []).length ? dash.items_by_status.map(item => <div key={item.status}><span className={`order-status ${item.status}`}>{item.status}</span><strong>{item.count}</strong></div>) : <p className="muted">Order status summaries will appear here.</p>}
        </div>
      </section>
    </main>
  )
}

// ========================================
// SELLER PRODUCTS
// ========================================

function SellerProducts() {
  const [items, setItems] = useState([])
  const [error, setError] = useState('')

  async function load() {
    const r = await apiFetch('/api/seller/products/')

    if (r.ok) {
      setItems(r.data)
      setError('')
    } else {
      setError(getErrorMessage(r.data))
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function del(id) {
    if (window.confirm('Delete this plant?')) {
      const r = await apiFetch(`/api/seller/products/${id}/`, {
        method: 'DELETE'
      })

      if (!r.ok) {
        setError(getErrorMessage(r.data))
        return
      }

      load()
    }
  }

  return (
    <main className="container">

      <div className="seller-products-page-heading">
        <div><span className="eyebrow">YOUR COLLECTION</span><h1>My plants</h1><p className="muted">Keep your plant catalogue fresh and up to date.</p></div>
        <Link className="button" to="/seller/products/new">＋ Add plant</Link>
      </div>

      {error && <p>{error}</p>}

      {items.length === 0 && !error && (
        <p>You haven't added any plants yet.</p>
      )}

      {items.length > 0 && (
        <div className="seller-products-list">

          <div className="seller-products-header">
            <span>Plant Name</span>
            <span>Price</span>
            <span>Action</span>
            <span>Action</span>
          </div>

          {items.map(p => (
            <div className="seller-product-row" key={p.id}>

              <b>{p.title}</b>

              <span>₹{p.price}</span>

              <Link className="edit-product-button" to={`/seller/products/${p.id}/edit`}>
                ✎ Edit plant
              </Link>

              <button
                className="small danger delete-product-button"
                onClick={() => del(p.id)}
              >
                Delete
              </button>

            </div>
          ))}

        </div>
      )}

    </main>
  )
}


// ========================================
// ADD / EDIT PRODUCT
// ========================================

function ProductEditor() {
  const { id } = useParams()
  const edit = Boolean(id)

  const nav = useNavigate()
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    title: '',
    brand: '',
    sunlight: 'Full Sun',
    pot_size: 6,
    category: 'Indoor Plants',
    price: '',
    imageUrl: 'https://picsum.photos/seed/newplant/500/500',
    availability: 'In Stock',
    description: '',
    is_rare: false
  })

  useEffect(() => {
    if (edit) {
      apiFetch(`/api/products/${id}/`).then(r => {
        if (r.ok) {
          setForm(previous => ({
            ...previous,
            ...r.data
          }))
        } else {
          setError(getErrorMessage(r.data))
        }
      })
    }
  }, [id])

  function change(e) {
    setForm({
      ...form,
      [e.target.name]:
        e.target.type === 'checkbox'
          ? e.target.checked
          : e.target.value
    })
  }

  async function submit(e) {
    e.preventDefault()
    setError('')

    const r = await apiFetch(
      edit
        ? `/api/seller/products/${id}/`
        : '/api/seller/products/new/',
      {
        method: edit ? 'PATCH' : 'POST',
        body: JSON.stringify({
          ...form,
          pot_size: Number(form.pot_size),
          price: Number(form.price)
        })
      }
    )

    if (!r.ok) {
      setError(getErrorMessage(r.data))
      return
    }

    nav('/seller/products')
  }

  return (
    <main className="container">

      <div className="seller-editor-heading"><span className="eyebrow">{edit ? 'UPDATE YOUR COLLECTION' : 'GROW YOUR COLLECTION'}</span><h1>{edit ? 'Edit plant details' : 'Add a new plant'}</h1><p className="muted">Keep your product information clear and up to date for customers.</p></div>

      <form className="panel formgrid" onSubmit={submit}>

        {error && <p className="error">{error}</p>}

        {[
          'title',
          'brand',
          'pot_size',
          'price',
          'imageUrl',
          'description'
        ].map(k => (
          <label key={k}>

            {k}

            <input
              name={k}
              value={form[k]}
              onChange={change}
              required={k !== 'description'}
            />

          </label>
        ))}

        <label>
          Sunlight

          <select
            name="sunlight"
            value={form.sunlight}
            onChange={change}
          >
            {[
              'Full Sun',
              'Partial Shade',
              'Low Light'
            ].map(x => (
              <option key={x} value={x}>{x}</option>
            ))}
          </select>
        </label>

        <label>
          Category

          <select
            name="category"
            value={form.category}
            onChange={change}
          >
            {[
              'Indoor Plants',
              'Outdoor Plants',
              'Succulents & Cacti',
              'Flowering Plants',
              'Aquatic Plants'
            ].map(x => (
              <option key={x} value={x}>{x}</option>
            ))}
          </select>
        </label>

        <label>
          Availability

          <select
            name="availability"
            value={form.availability}
            onChange={change}
          >
            <option>In Stock</option>
            <option>Out of Stock</option>
          </select>
        </label>

        <label className="checkbox-label">

          <input
            type="checkbox"
            name="is_rare"
            checked={form.is_rare}
            onChange={change}
          />

          Members-only product (only logged-in customers can view and order)

        </label>

        <button className="button">
          Save plant
        </button>

      </form>

    </main>
  )
}


// ========================================
// SELLER ORDERS
// ========================================

function SellerOrders() {
  const [items, setItems] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState(null)

  async function load() {
    const r = await apiFetch('/api/seller/orders/')
    if (r.ok) { setItems(r.data); setError('') }
    else setError(getErrorMessage(r.data))
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function advance(id) {
    setBusyId(id)
    const r = await apiFetch(`/api/seller/orders/${id}/`, { method: 'PATCH', body: '{}' })
    if (!r.ok) setError(getErrorMessage(r.data))
    await load()
    setBusyId(null)
  }

  const grouped = Object.values(items.reduce((acc, item) => {
    const key = item.order_number || `order-${item.id}`
    if (!acc[key]) acc[key] = { key, order_number: item.order_number || `Order item #${item.id}`, customer_name: item.customer_name || 'Customer', customer_phone: item.customer_phone || '', order_created_at: item.order_created_at, delivery_address: item.delivery_address || '', items: [] }
    acc[key].items.push(item)
    return acc
  }, {})).map(order => {
    const statuses = [...new Set(order.items.map(item => item.status))]
    const status = statuses.length === 1 ? statuses[0] : (statuses.every(value => value === 'cancelled') ? 'cancelled' : 'processing')
    return { ...order, status, total: order.items.reduce((sum, x) => sum + Number(x.unit_price) * Number(x.quantity), 0) }
  })

  const filtered = grouped.filter(order => {
    const matchesStatus = filter === 'all' || order.items.some(item => item.status === filter)
    const term = search.trim().toLowerCase()
    const matchesSearch = !term || `${order.order_number} ${order.customer_name} ${order.items.map(x => x.product_title).join(' ')}`.toLowerCase().includes(term)
    return matchesStatus && matchesSearch
  })
  const counts = {
    all: grouped.length,
    placed: grouped.filter(x => x.items.some(item => item.status === 'placed')).length,
    shipped: grouped.filter(x => x.items.some(item => item.status === 'shipped')).length,
    delivered: grouped.filter(x => x.items.some(item => item.status === 'delivered')).length
  }

  return (
    <main className="container seller-orders-page">
      <div className="seller-orders-hero"><div><span className="eyebrow">FULFILMENT CENTRE</span><h1>Orders to grow on</h1><p>Every order is a new home for one of your plants. Keep each delivery moving.</p></div><div className="seller-orders-hero-icon">📦</div></div>
      <div className="seller-order-stats">
        <article><span>Total orders</span><strong>{counts.all}</strong><small>All customer orders</small></article>
        <article className="pending"><span>Needs attention</span><strong>{counts.placed}</strong><small>Ready to be shipped</small></article>
        <article><span>On the way</span><strong>{counts.shipped}</strong><small>Shipped to customers</small></article>
        <article><span>Delivered</span><strong>{counts.delivered}</strong><small>Successfully completed</small></article>
      </div>
      <div className="seller-orders-toolbar"><div><h2>Manage fulfilment</h2><p className="muted">Search orders or filter by their current stage.</p></div><input aria-label="Search orders" placeholder="Search order, customer or plant..." value={search} onChange={e => setSearch(e.target.value)} /></div>
      <div className="seller-order-filters">{[['all','All orders'],['placed','Pending'],['shipped','Shipped'],['delivered','Delivered']].map(([value,label]) => <button key={value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>{label}<span>{counts[value]}</span></button>)}</div>
      {error && <p className="error">{error}</p>}
      {loading ? <div className="empty-state">Loading your orders...</div> : filtered.length === 0 ? <div className="orders-empty-state"><span>🌱</span><h2>{grouped.length ? 'No orders match this view' : 'Your first order is on its way'}</h2><p>{grouped.length ? 'Try another status or search term.' : 'Customer orders will appear here when someone buys your plants.'}</p><button className="button secondary" onClick={() => { setFilter('all'); setSearch('') }}>Show all orders</button></div> : (
        <div className="seller-order-cards">{filtered.map(order => <article className="seller-order-card" key={order.key}>
          <div className="seller-order-card-head"><div><span className="order-card-kicker">ORDER NUMBER</span><strong>{order.order_number}</strong><small>{order.order_created_at ? new Date(order.order_created_at).toLocaleString() : 'Order date unavailable'}</small></div><span className={`order-status ${order.status === 'processing' ? 'placed' : order.status}`}>{order.status === 'processing' ? 'Partially processed' : order.status}</span></div>
          <div className="seller-order-customer"><div><span>Customer</span><strong>{order.customer_name}</strong></div>{order.customer_phone && <div><span>Contact</span><strong>{order.customer_phone}</strong></div>}<div><span>Order value</span><strong>₹{order.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></div></div>
          <div className="seller-order-products">{order.items.map(item => <div className="seller-order-product" key={item.id}><img src={item.image_url} alt={item.product_title}/><div><strong>{item.product_title}</strong><small>{item.product_brand} · {item.pot_size} inch pot · Qty {item.quantity}</small><small>₹{Number(item.unit_price).toLocaleString('en-IN')} each</small></div><span className={`order-status ${item.status}`}>{item.status}</span></div>)}</div>
          {order.delivery_address && <div className="seller-order-delivery"><span>⌖ Delivery address</span><p>{order.delivery_address}</p></div>}
          <div className="seller-order-card-footer"><div className="seller-order-mini-progress"><span className={order.status !== 'cancelled' ? 'done' : ''}>Placed</span><i/><span className={['shipped','delivered'].includes(order.status) ? 'done' : ''}>Shipped</span><i/><span className={order.status === 'delivered' ? 'done' : ''}>Delivered</span></div><div className="seller-order-actions">{order.items.some(x => x.status === 'placed') && <button className="button" disabled={busyId !== null} onClick={() => advance(order.items.find(x => x.status === 'placed').id)}>{busyId === order.items.find(x => x.status === 'placed')?.id ? 'Updating...' : 'Mark as shipped →'}</button>}{order.items.some(x => x.status === 'shipped') && <button className="button" disabled={busyId !== null} onClick={() => advance(order.items.find(x => x.status === 'shipped').id)}>{busyId === order.items.find(x => x.status === 'shipped')?.id ? 'Updating...' : 'Mark as delivered →'}</button>}{order.items.every(x => ['delivered','cancelled'].includes(x.status)) && <span className="completed-text">✓ Order completed</span>}</div></div>
        </article>)}</div>
      )}
    </main>
  )
}


// ========================================
// WISHLIST, COMPARE, CARE, REVIEWS & ASSISTANT
// ========================================

function WishlistButton({ productId }) {
  const { user, wishlistIds, toggleWishlist } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const saved = wishlistIds.includes(Number(productId))

  if (user?.user_type === 'seller') return null

  async function handleClick() {
    if (!user) {
      navigate('/login', { state: { from: location.pathname + location.search } })
      return
    }
    await toggleWishlist(productId)
  }

  return (
    <button
      type="button"
      className={`icon-action ${saved ? 'is-saved' : ''}`}
      onClick={handleClick}
      aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
      title={saved ? 'Remove from wishlist' : 'Add to wishlist'}
    >
      {saved ? '♥ Saved' : '♡ Wishlist'}
    </button>
  )
}

function CompareButton({ productId }) {
  const { compareIds, toggleCompare } = useAuth()
  const selected = compareIds.includes(Number(productId))
  return (
    <button
      type="button"
      className={`icon-action ${selected ? 'is-selected' : ''}`}
      onClick={() => toggleCompare(productId)}
    >
      {selected ? '✓ Comparing' : '+ Compare'}
    </button>
  )
}

function Wishlist() {
  const { user, addToCart, toggleWishlist } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  async function load() {
    setLoading(true)
    const response = await apiFetch('/api/products/wishlist/')
    if (response.ok) setItems(response.data)
    else setMessage(getErrorMessage(response.data))
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function remove(id) {
    const ok = await toggleWishlist(id)
    if (ok) setItems(current => current.filter(item => Number(item.id) !== Number(id)))
  }

  async function moveToCart(id) {
    const ok = await addToCart(id)
    setMessage(ok ? 'Plant added to your cart.' : 'Could not add this plant to your cart.')
  }

  if (user?.user_type !== 'customer') {
    return <main className="container"><h1>Wishlist</h1><p>Please sign in with a customer account to use your wishlist.</p></main>
  }

  return (
    <main className="container">
      <div className="pagehead"><div><span className="eyebrow">YOUR PERSONAL COLLECTION</span><h1>My Wishlist</h1><p className="muted">Keep the plants you love close.</p></div></div>
      {message && <p className="notice">{message}</p>}
      {loading ? <div className="skeleton-grid">{[1,2,3].map(n => <div className="skeleton-card" key={n}/>)}</div> :
        items.length === 0 ? <div className="empty-state"><span>♡</span><h2>Your wishlist is waiting to grow</h2><p>Save plants you love and find them here later.</p><Link className="button" to="/products">Explore plants</Link></div> :
        <div className="grid">{items.map(plant => (
          <article className="product" key={plant.id}>
            <Link to={`/products/${plant.id}`}><img src={plant.imageUrl} alt={plant.title}/></Link>
            <div className="productbody">
              <small>{plant.brand} · {plant.category}</small>
              <h3><Link to={`/products/${plant.id}`}>{plant.title}</Link></h3>
              <strong>₹{Number(plant.price).toLocaleString('en-IN')}</strong>
              <div className="wishlist-card-actions">
                <button className="small" disabled={plant.availability !== 'In Stock'} onClick={() => moveToCart(plant.id)}>Add to cart</button>
                <button className="small secondary" onClick={() => remove(plant.id)}>Remove</button>
              </div>
            </div>
          </article>
        ))}</div>}
    </main>
  )
}

function PlantCareGuide() {
  const guides = [
    { title: 'Water thoughtfully', icon: '💧', text: 'Check the top layer of soil before watering. Many indoor plants prefer the soil to dry slightly between watering sessions. Always use pots with drainage.' },
    { title: 'Find the right light', icon: '☀️', text: 'Match the plant to its sunlight preference. Low-light plants still need indirect light; full-sun plants generally need a brighter location.' },
    { title: 'Choose good drainage', icon: '🪴', text: 'Use a pot with drainage holes and a suitable potting mix. Do not let roots sit in standing water.' },
    { title: 'Clean the leaves', icon: '🌿', text: 'Gently wipe dusty leaves with a soft, damp cloth. This helps keep foliage clean and lets the plant use available light.' },
    { title: 'Observe before changing', icon: '🔎', text: 'Yellowing, drooping or dry edges can have several causes. Check light, soil moisture and drainage before changing your routine.' },
    { title: 'Feed seasonally', icon: '🌱', text: 'If using fertiliser, follow its label and avoid overfeeding. Reduce feeding when growth naturally slows.' }
  ]
  return (
    <main className="container care-page">
      <div className="care-hero"><span className="eyebrow">GROW WITH CONFIDENCE</span><h1>A little care makes a world of difference.</h1><p>Simple, practical guidance to help your plants settle in and thrive.</p></div>
      <div className="care-guide-grid">{guides.map(item => <article className="care-guide-card" key={item.title}><span>{item.icon}</span><h2>{item.title}</h2><p>{item.text}</p></article>)}</div>
      <section className="panel care-note"><h2>Not sure what your plant needs?</h2><p>Open any plant's details page to see its listed sunlight preference and pot size, then use those details to choose a suitable spot and potting setup.</p><Link className="button" to="/products">Explore plants</Link></section>
    </main>
  )
}

function ComparePlants() {
  const { compareIds, toggleCompare } = useAuth()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      const results = await Promise.all(compareIds.map(id => apiFetch(`/api/products/${id}/`)))
      if (active) setProducts(results.filter(r => r.ok).map(r => r.data))
      if (active) setLoading(false)
    }
    load()
    return () => { active = false }
  }, [compareIds])

  return (
    <main className="container">
      <div className="pagehead"><div><span className="eyebrow">MAKE THE RIGHT CHOICE</span><h1>Compare plants</h1><p className="muted">Choose up to three plants from the collection to compare.</p></div><Link to="/products" className="button">Browse plants</Link></div>
      {loading ? <p>Loading comparison...</p> : products.length === 0 ? <div className="empty-state"><span>⇄</span><h2>No plants selected yet</h2><p>Use the Compare button on product cards to add plants here.</p><Link className="button" to="/products">Explore plants</Link></div> :
        <div className="compare-grid">{products.map(p => <article className="compare-card" key={p.id}>
          <button className="compare-remove" onClick={() => toggleCompare(p.id)}>× Remove</button>
          <img src={p.imageUrl} alt={p.title}/><h2>{p.title}</h2>
          <dl><dt>Price</dt><dd>₹{Number(p.price).toLocaleString('en-IN')}</dd><dt>Category</dt><dd>{p.category}</dd><dt>Sunlight</dt><dd>{p.sunlight}</dd><dt>Pot size</dt><dd>{p.pot_size} inches</dd><dt>Rating</dt><dd>⭐ {Number(p.rating).toFixed(1)} ({p.total_reviews})</dd><dt>Availability</dt><dd>{p.availability}</dd></dl>
          <Link className="button" to={`/products/${p.id}`}>View details</Link>
        </article>)}</div>}
      <p className="muted compare-count">{compareIds.length}/3 plants selected</p>
    </main>
  )
}

function ProductReviews({ productId, onReviewSaved }) {
  const { user } = useAuth()
  const [reviews, setReviews] = useState([])
  const [rating, setRating] = useState('5')
  const [comment, setComment] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    const response = await apiFetch(`/api/products/${productId}/reviews/`)
    if (response.ok) setReviews(response.data)
  }
  useEffect(() => { load() }, [productId])

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    const response = await apiFetch(`/api/products/${productId}/reviews/`, {
      method: 'POST',
      body: JSON.stringify({ rating: Number(rating), comment })
    })
    if (response.ok) {
      setComment('')
      setMessage('Thank you! Your review has been saved.')
      await load()
      if (onReviewSaved) await onReviewSaved()
    } else setMessage(getErrorMessage(response.data))
    setSaving(false)
  }

  return (
    <section className="reviews-section">
      <div className="pagehead"><div><span className="eyebrow">FROM THE PLANT COMMUNITY</span><h2>Customer reviews</h2><p className="muted">Share your experience with this plant.</p></div></div>
      {user?.user_type === 'customer' ? <form className="review-form panel" onSubmit={submit}>
        <label>Rating<select value={rating} onChange={e => setRating(e.target.value)}>{[5,4,3,2,1].map(n => <option key={n} value={n}>{n} stars</option>)}</select></label>
        <label>Your review<textarea value={comment} onChange={e => setComment(e.target.value)} minLength={5} maxLength={1500} required placeholder="How is your plant doing?"/></label>
        <button disabled={saving}>{saving ? 'Submitting...' : 'Submit review'}</button>
        {message && <p className="notice">{message}</p>}
      </form> : !user ? <p className="muted">Please <Link to="/login">log in</Link> as a customer to write a review.</p> : <p className="muted">Seller accounts cannot submit customer reviews.</p>}
      {reviews.length === 0 ? <div className="empty-state compact-empty"><p>No written reviews yet. Be the first to share your experience.</p></div> :
        <div className="review-list">{reviews.map(review => <article className="review-card" key={review.id}><div><strong>{review.username}</strong><span className="review-stars">{'★'.repeat(review.rating)}{'☆'.repeat(5-review.rating)}</span></div><p>{review.comment}</p><small>{new Date(review.created_at).toLocaleDateString()}</small></article>)}</div>}
    </section>
  )
}

function OrderTrackingTimeline({ status }) {
  const steps = ['placed', 'shipped', 'delivered']
  if (status === 'cancelled') return <div className="tracking-timeline cancelled"><strong>Order cancelled</strong><p>This order is no longer being processed.</p></div>
  const active = steps.indexOf(status)
  return <div className="tracking-timeline"><h3>Order progress</h3><div className="tracking-steps">{steps.map((step, index) => <div className={`tracking-step ${index <= active ? 'complete' : ''}`} key={step}><span>{index < active ? '✓' : index + 1}</span><b>{step[0].toUpperCase() + step.slice(1)}</b></div>)}</div><p className="muted">Your order status is updated by the seller as it moves through fulfilment.</p></div>
}

function PlantAssistant() {
  const [open, setOpen] = useState(false)
  const [answer, setAnswer] = useState('Hello! I can help you explore plants. Choose a question below.')
  const choices = [
    ['Beginner-friendly plants', 'Start with a plant whose light needs match your space. Browse Indoor Plants and check each product’s sunlight preference before choosing.'],
    ['Plants for low light', 'Look for plants marked Low Light or Partial Shade. Even low-light plants need some indirect natural light.'],
    ['How often should I water?', 'There is no single schedule for every plant. Check the top layer of soil first and water when it begins to feel dry. Avoid waterlogging.'],
    ['Find plants under ₹500', 'Open the Plants page and set the maximum price to ₹500, then select Apply Filters.']
  ]
  return <div className="plant-assistant">
    {open && <div className="assistant-panel"><div className="assistant-heading"><strong>PlantParadise Assistant</strong><button onClick={() => setOpen(false)}>×</button></div><p>{answer}</p><div className="assistant-choices">{choices.map(([q,a]) => <button key={q} onClick={() => setAnswer(a)}>{q}</button>)}</div><Link to="/plant-care" onClick={() => setOpen(false)}>Open Plant Care Guide →</Link></div>}
    <button className="assistant-launcher" onClick={() => setOpen(value => !value)} aria-label="Open PlantParadise Assistant">{open ? '×' : '🌿'}<span>{open ? 'Close' : 'Plant help'}</span></button>
  </div>
}


// ========================================
// GLOBAL TOAST NOTIFICATION
// ========================================

function ToastNotification({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(onClose, 3200)
    return () => window.clearTimeout(timer)
  }, [toast, onClose])

  if (!toast) return null

  return (
    <div
      className={`cart-toast cart-toast--${toast.type || 'success'}`}
      role={toast.type === 'error' ? 'alert' : 'status'}
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
    >
      <span className="cart-toast-icon" aria-hidden="true">
        {toast.type === 'error' ? '!' : toast.type === 'info' ? 'i' : '✓'}
      </span>
      <span className="cart-toast-message">{toast.message}</span>
      <button
        type="button"
        className="cart-toast-close"
        onClick={onClose}
        aria-label="Dismiss notification"
      >
        ×
      </button>
    </div>
  )
}

// ========================================
// MAIN APP
// ========================================

export default function App() {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [cart, setCart] = useState(null)
  const [wishlistIds, setWishlistIds] = useState([])
  const [compareIds, setCompareIds] = useState([])
  const [toast, setToast] = useState(null)

  function showToast(message, type = 'success') {
    setToast({ message, type, id: Date.now() })
  }

  async function refreshWishlist(currentUser = user) {
    if (!currentUser || currentUser.user_type !== 'customer') {
      setWishlistIds([])
      return
    }
    const response = await apiFetch('/api/products/wishlist/')
    if (response.ok) setWishlistIds(response.data.map(item => Number(item.id)))
  }

  async function toggleWishlist(productId) {
    if (!user || user.user_type !== 'customer') return false
    const id = Number(productId)
    if (wishlistIds.includes(id)) {
      const response = await apiFetch(`/api/products/wishlist/${id}/`, { method: 'DELETE' })
      if (response.ok) setWishlistIds(current => current.filter(value => value !== id))
      return response.ok
    }
    const response = await apiFetch('/api/products/wishlist/', {
      method: 'POST',
      body: JSON.stringify({ product: id })
    })
    if (response.ok) setWishlistIds(current => current.includes(id) ? current : [...current, id])
    return response.ok
  }

  function toggleCompare(productId) {
    const id = Number(productId)

    if (compareIds.includes(id)) {
      setCompareIds(current => current.filter(value => value !== id))
      return
    }

    if (compareIds.length >= 3) {
      showToast('You can compare up to three plants at a time.', 'info')
      return
    }

    setCompareIds(current => current.includes(id) ? current : [...current, id])
  }

  async function refreshCart(currentUser = user) {
    if (!currentUser || currentUser.user_type !== 'customer') {
      setCart(null)
      return
    }

    try {
      const r = await apiFetch('/api/cart/')

      if (r.ok) {
        setCart(r.data)
      }
    } catch (error) {
      console.error('Cart loading failed:', error)
    }
  }

  async function addToCart(productId, quantity = 1) {
    const r = await apiFetch('/api/cart/add/', {
      method: 'POST',
      body: JSON.stringify({
        product: productId,
        quantity
      })
    })

    if (r.ok) {
      setCart(r.data)
      return true
    }

    return false
  }

  async function updateCartQuantity(itemId, quantity) {
    if (quantity <= 0) {
      return removeCartItem(itemId)
    }

    const r = await apiFetch(`/api/cart/items/${itemId}/`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity })
    })

    if (r.ok) {
      setCart(r.data)
      return true
    }

    return false
  }

  async function removeCartItem(itemId) {
    const r = await apiFetch(`/api/cart/items/${itemId}/`, {
      method: 'DELETE'
    })

    if (r.ok) {
      setCart(r.data)
      return true
    }

    return false
  }

  async function refreshUser() {
    setAuthLoading(true)

    try {
      if (!getAccessToken()) {
        setUser(null)
        setCart(null)
        setWishlistIds([])
        return null
      }

      const r = await apiFetch('/api/users/me/')

      if (r.ok) {
        setUser(r.data)
        await refreshCart(r.data)
        await refreshWishlist(r.data)
        return r.data
      } else {
        setUser(null)
        setCart(null)
        setWishlistIds([])
        return null
      }
    } catch (error) {
      console.error('Authentication check failed:', error)
      setUser(null)
      setCart(null)
      setWishlistIds([])
      return null
    } finally {
      setAuthLoading(false)
    }
  }

  async function logout() {
    const refresh = getRefreshToken()

    try {
      if (refresh) {
        await apiFetch('/api/users/logout/', {
          method: 'POST',
          body: JSON.stringify({ refresh })
        })
      }
    } finally {
      clearTokens()
      setUser(null)
      setCart(null)
      setWishlistIds([])

      showToast('You have been logged out successfully. See you again soon!', 'success')
    }
  }

  useEffect(() => {
    refreshUser()
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        refreshUser,
        logout,
        authLoading,
        cart,
        setCart,
        refreshCart,
        addToCart,
        updateCartQuantity,
        removeCartItem,
        wishlistIds,
        toggleWishlist,
        compareIds,
        toggleCompare,
        showToast
      }}
    >

      <Header />
      <ToastNotification toast={toast} onClose={() => setToast(null)} />

      <Routes>

        <Route path="/" element={<Home />} />

        <Route path="/products" element={<Products />} />

        <Route path="/plant-care" element={<PlantCareGuide />} />

        <Route path="/compare" element={<ComparePlants />} />

        <Route
          path="/wishlist"
          element={<Protected customer><Wishlist /></Protected>}
        />

        <Route
          path="/products/:id"
          element={<ProductDetails />}
        />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        <Route
          path="/cart"
          element={
            <Protected customer>
              <Cart />
            </Protected>
          }
        />

        <Route
          path="/checkout"
          element={
            <Protected customer>
              <Checkout />
            </Protected>
          }
        />

        <Route
          path="/orders"
          element={
            <Protected customer>
              <Orders />
            </Protected>
          }
        />

        <Route
          path="/orders/:id"
          element={
            <Protected customer>
              <OrderDetail />
            </Protected>
          }
        />

        <Route
          path="/seller"
          element={
            <Protected seller>
              <Seller />
            </Protected>
          }
        />

        <Route
          path="/seller/products"
          element={
            <Protected seller>
              <SellerProducts />
            </Protected>
          }
        />

        <Route
          path="/seller/products/new"
          element={
            <Protected seller>
              <ProductEditor />
            </Protected>
          }
        />

        <Route
          path="/seller/products/:id/edit"
          element={
            <Protected seller>
              <ProductEditor />
            </Protected>
          }
        />

        <Route
          path="/seller/orders"
          element={
            <Protected seller>
              <SellerOrders />
            </Protected>
          }
        />

        <Route
          path="*"
          element={
            <main className="container">
              <h1>Page not found</h1>
              <Link to="/">Go home</Link>
            </main>
          }
        />

      </Routes>

      <PlantAssistant />

      <footer>
        © 2026 PlantParadise · Grow your happiness 🌱
      </footer>

    </AuthContext.Provider>
  )
}
