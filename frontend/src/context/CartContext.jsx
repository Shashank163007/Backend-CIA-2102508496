import { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { AuthContext, CartContext } from './contexts.js'
import { cartService } from '../services/cartService.js'

const EMPTY_CART = { items: [], subtotalPaise: 0 }

export function CartProvider({ children }) {
  const auth = useContext(AuthContext)
  const [cart, setCart] = useState(EMPTY_CART)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const refreshCart = useCallback(async () => {
    if (!auth?.isAuthenticated || auth?.role !== 'customer') {
      setCart(EMPTY_CART)
      setError(null)
      return EMPTY_CART
    }
    setLoading(true)
    try {
      const data = await cartService.getCart()
      const normalized = {
        items: Array.isArray(data?.items) ? data.items : [],
        subtotalPaise: Number(data?.subtotalPaise || 0),
      }
      setCart(normalized)
      setError(null)
      return normalized
    } catch (err) {
      setError(err)
      return null
    } finally {
      setLoading(false)
    }
  }, [auth?.isAuthenticated, auth?.role])

  useEffect(() => {
    if (auth?.isAuthenticated && auth?.role === 'customer') {
      refreshCart()
    } else {
      setCart(EMPTY_CART)
      setError(null)
    }
  }, [auth?.isAuthenticated, auth?.role, refreshCart])

  const addItem = useCallback(async (productId, quantity = 1) => {
    const data = await cartService.addItem(productId, quantity)
    const normalized = {
      items: Array.isArray(data?.items) ? data.items : [],
      subtotalPaise: Number(data?.subtotalPaise || 0),
    }
    setCart(normalized)
    setError(null)
    return normalized
  }, [])

  const updateItem = useCallback(async (itemId, quantity) => {
    const data = await cartService.updateItem(itemId, quantity)
    const normalized = {
      items: Array.isArray(data?.items) ? data.items : [],
      subtotalPaise: Number(data?.subtotalPaise || 0),
    }
    setCart(normalized)
    setError(null)
    return normalized
  }, [])

  const removeItem = useCallback(
    async (itemId) => {
      await cartService.removeItem(itemId)
      return refreshCart()
    },
    [refreshCart]
  )

  const clearLocalCart = useCallback(() => {
    setCart(EMPTY_CART)
  }, [])

  const value = useMemo(() => {
    const itemCount = cart.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
    return {
      cart,
      items: cart.items,
      subtotalPaise: cart.subtotalPaise,
      itemCount,
      loading,
      error,
      refreshCart,
      addItem,
      updateItem,
      removeItem,
      clearLocalCart,
    }
  }, [cart, loading, error, refreshCart, addItem, updateItem, removeItem, clearLocalCart])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
