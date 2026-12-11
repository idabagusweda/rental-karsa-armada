import { createContext, useContext, useReducer, useEffect } from 'react'
import { rangesOverlap, diffInDays } from '../utils/dates'

const CartContext = createContext(null)

const initialState = { items: [] }

function createCartItemId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `cart-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function normalizeStoredItem(item) {
  return {
    ...item,
    cart_item_id: item.cart_item_id || createCartItemId(),
    // Cart lama belum menyimpan quantity. Nilai historisnya dipertahankan sebagai satu unit.
    addons: Array.isArray(item.addons)
      ? item.addons.map(addon => ({ ...addon, quantity: Math.max(1, Number(addon.quantity) || 1) }))
      : [],
  }
}

function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD_ITEM':
      return { ...state, items: [...state.items, action.payload] }
    case 'UPDATE_ITEM':
      return {
        ...state,
        items: state.items.map(item => item.cart_item_id === action.payload.cartItemId
          ? { ...item, ...action.payload.updates }
          : item),
      }
    case 'REMOVE_ITEM':
      return {
        ...state,
        items: state.items.filter(item => item.cart_item_id !== action.payload),
      }
    case 'CLEAR':
      return { ...initialState }
    case 'SET_ITEMS':
      return { ...state, items: action.payload }
    default:
      return state
  }
}

function loadInitialState() {
  try {
    const stored = localStorage.getItem('rental_karsa_cart')
    if (stored) {
      const parsed = JSON.parse(stored)
      if (parsed && Array.isArray(parsed.items)) {
        return { items: parsed.items.map(normalizeStoredItem) }
      }
    }
  } catch (error) {
    console.error('Failed to parse cart from local storage', error)
  }
  return initialState
}

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, initialState, loadInitialState)

  useEffect(() => {
    try {
      localStorage.setItem('rental_karsa_cart', JSON.stringify(state))
    } catch (error) {
      console.error('Failed to save cart to local storage', error)
    }
  }, [state])

  const addItem = (item) => {
    if (item.start_date && item.end_date) {
      const days = diffInDays(item.end_date, item.start_date)
      if (days < 0) {
        throw new Error('Tanggal selesai tidak boleh sebelum tanggal mulai.')
      }
    }

    dispatch({
      type: 'ADD_ITEM',
      payload: normalizeStoredItem(item),
    })
  }

  const updateItem = (cartItemId, updates) => {
    dispatch({ type: 'UPDATE_ITEM', payload: { cartItemId, updates } })
  }

  const removeItem = (item) => {
    const cartItemId = typeof item === 'string' ? item : item.cart_item_id
    if (cartItemId) {
      dispatch({ type: 'REMOVE_ITEM', payload: cartItemId })
    }
  }

  const clearCart = () => dispatch({ type: 'CLEAR' })

  const hasOverlap = (vehicleId, start, end) => state.items.some(item => {
    if (item.vehicle_id !== vehicleId) return false
    return rangesOverlap(start, end, item.start_date, item.end_date)
  })

  const count = state.items.length

  return (
    <CartContext.Provider value={{ items: state.items, count, addItem, updateItem, removeItem, clearCart, hasOverlap }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used within a CartProvider')
  return context
}
