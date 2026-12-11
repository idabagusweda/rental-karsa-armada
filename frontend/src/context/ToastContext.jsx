import { createContext, useContext, useState, useCallback, useRef } from 'react'

const ToastContext = createContext()

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  // Simpan removeToast di ref agar addToast tidak perlu re-capture lewat deps
  const removeToastRef = useRef(null)

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  // Pasang ref setiap render (stabil karena removeToast tidak berubah)
  removeToastRef.current = removeToast

  const addToast = useCallback((message, type = 'info', duration, action = null) => {
    // Error & warning defaultnya lebih lama (7 s) agar user sempat membaca
    const defaultDuration = (type === 'error' || type === 'warning') ? 7000 : 5000
    const finalDuration = duration !== undefined ? duration : defaultDuration

    const id = Date.now() + Math.random()
    setToasts(prev => [...prev, { id, message, type, duration: finalDuration, action }])

    if (finalDuration > 0) {
      setTimeout(() => {
        removeToastRef.current?.(id)
      }, finalDuration)
    }
  }, [])

  const success = useCallback((message, duration) => {
    addToast(message, 'success', duration)
  }, [addToast])

  const error = useCallback((message, duration) => {
    addToast(message, 'error', duration)
  }, [addToast])

  const info = useCallback((message, duration) => {
    addToast(message, 'info', duration)
  }, [addToast])

  const warning = useCallback((message, duration) => {
    addToast(message, 'warning', duration)
  }, [addToast])

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast, success, error, info, warning }}>
      {children}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return context
}
