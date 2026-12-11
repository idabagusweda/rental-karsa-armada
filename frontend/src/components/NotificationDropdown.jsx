import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import ConfirmDialog from './ConfirmDialog'
import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  deleteAllNotifications,
} from '../api/notificationService'

function formatTimeAgo(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (isNaN(date.getTime())) return ''

  const now = new Date()
  const diffInSeconds = Math.floor((now - date) / 1000)

  if (diffInSeconds < 60) return 'Baru saja'
  const diffInMinutes = Math.floor(diffInSeconds / 60)
  if (diffInMinutes < 60) return `${diffInMinutes} mnt lalu`
  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) return `${diffInHours} jam lalu`
  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays < 7) return `${diffInDays} hr lalu`

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
  }).format(date)
}

function getCategoryConfig(category) {
  switch (category) {
    case 'payment':
      return {
        label: 'Pembayaran',
        badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
        icon: (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
          </svg>
        ),
      }
    case 'transaction':
      return {
        label: 'Rental',
        badgeClass: 'bg-raised text-ink-secondary border-line',
        icon: (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        ),
      }
    case 'return':
      return {
        label: 'Pengembalian',
        badgeClass: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
        icon: (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        ),
      }
    case 'offer':
    case 'promo':
      return {
        label: 'Penawaran',
        badgeClass: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
        icon: (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
        ),
      }
    default:
      return {
        label: 'Info',
        badgeClass: 'bg-zinc-800 text-zinc-300 border-zinc-700',
        icon: (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        ),
      }
  }
}

export default function NotificationDropdown() {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState('all') // 'all' | 'unread'
  const [actionInProgress, setActionInProgress] = useState(false)
  const [deleteAllConfirmOpen, setDeleteAllConfirmOpen] = useState(false)
  const dropdownRef = useRef(null)

  // Fetch unread count periodically
  const fetchUnreadCount = useCallback(async () => {
    if (!user) return
    try {
      const count = await getUnreadNotificationCount()
      setUnreadCount(Number(count) || 0)
    } catch {
      // Fail silently to avoid noisy UI when network or server reloads
    }
  }, [user])

  // Fetch notifications list
  const fetchList = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const data = await getNotifications({ per_page: 25 })
      setNotifications(Array.isArray(data) ? data : [])
    } catch {
      setNotifications([])
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    fetchUnreadCount()
    const timer = setInterval(fetchUnreadCount, 30000)
    return () => clearInterval(timer)
  }, [fetchUnreadCount])

  useEffect(() => {
    if (isOpen) {
      fetchList()
    }
  }, [isOpen, fetchList])

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Close on ESC
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    if (isOpen) {
      document.addEventListener('keydown', handleEsc)
      return () => document.removeEventListener('keydown', handleEsc)
    }
  }, [isOpen])

  const handleMarkAsRead = async (id) => {
    try {
      await markNotificationAsRead(id)
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n))
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
    } catch (err) {
      // F-15: beri tahu user jika aksi gagal (bukan silent)
      toast.error('Gagal menandai notifikasi sebagai dibaca.')
    }
  }

  const handleMarkAllAsRead = async () => {
    if (actionInProgress || unreadCount === 0) return
    setActionInProgress(true)
    try {
      await markAllNotificationsAsRead()
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() }))
      )
      setUnreadCount(0)
    } catch (err) {
      // F-15: beri tahu user jika aksi gagal (bukan silent)
      toast.error('Gagal menandai semua notifikasi sebagai dibaca. Silakan coba lagi.')
    } finally {
      setActionInProgress(false)
    }
  }

  const handleDelete = async (e, id) => {
    e.stopPropagation()
    try {
      await deleteNotification(id)
      setNotifications((prev) => {
        const target = prev.find((n) => n.id === id)
        if (target && !target.read_at) {
          setUnreadCount((c) => Math.max(0, c - 1))
        }
        return prev.filter((n) => n.id !== id)
      })
    } catch (err) {
      // F-15: beri tahu user jika aksi gagal (bukan silent)
      toast.error('Gagal menghapus notifikasi. Silakan coba lagi.')
    }
  }

  const handleDeleteAll = () => {
    if (actionInProgress || notifications.length === 0) return
    // F-15: gunakan ConfirmDialog, bukan window.confirm
    setDeleteAllConfirmOpen(true)
  }

  const handleDeleteAllConfirmed = async () => {
    setActionInProgress(true)
    try {
      await deleteAllNotifications()
      setNotifications([])
      setUnreadCount(0)
      setDeleteAllConfirmOpen(false)
    } catch (err) {
      // F-15: beri tahu user jika aksi gagal (bukan silent)
      toast.error('Gagal menghapus semua notifikasi. Silakan coba lagi.')
      setDeleteAllConfirmOpen(false)
    } finally {
      setActionInProgress(false)
    }
  }

  const handleItemClick = async (notif) => {
    if (!notif.read_at) {
      await handleMarkAsRead(notif.id)
    }
    setIsOpen(false)

    if (notif.action_url) {
      // Direct customer rental details to /rentals
      const targetUrl = notif.action_url.startsWith('/rentals/')
        ? '/rentals'
        : notif.action_url
      navigate(targetUrl)
    }
  }

  const displayedNotifications = notifications.filter((item) => {
    if (filter === 'unread') return !item.read_at
    return true
  })

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        type="button"
        aria-label={`Notifikasi${unreadCount > 0 ? ` - ${unreadCount} belum dibaca` : ''}`}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative p-2 rounded-lg text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>

        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 bg-danger text-black text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-black px-1 shadow-sm">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-zinc-800 py-3 z-50 animate-fadeIn">
          {/* Header */}
          <div className="px-4 pb-3 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">Notifikasi</h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-danger-soft text-danger border border-danger/30">
                  {unreadCount} baru
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllAsRead}
                  disabled={actionInProgress}
                  title="Tandai semua sudah dibaca"
                  className="p-1.5 rounded-lg text-gray-500 dark:text-zinc-400 hover:text-black dark:hover:text-white hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors text-xs font-medium flex items-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="hidden sm:inline">Baca Semua</span>
                </button>
              )}

              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={handleDeleteAll}
                  disabled={actionInProgress}
                  title="Hapus semua notifikasi"
                  className="p-1.5 rounded-lg text-gray-400 hover:text-rose-500 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="px-4 py-2 border-b border-gray-100 dark:border-zinc-800 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                filter === 'all'
                  ? 'bg-black dark:bg-white text-white dark:text-black shadow-sm'
                  : 'text-gray-500 dark:text-zinc-400 hover:text-black dark:hover:text-white'
              }`}
            >
              Semua ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                filter === 'unread'
                  ? 'bg-black dark:bg-white text-white dark:text-black shadow-sm'
                  : 'text-gray-500 dark:text-zinc-400 hover:text-black dark:hover:text-white'
              }`}
            >
              Belum Dibaca ({unreadCount})
            </button>
          </div>

          {/* Body: Notifications List */}
          <div className="max-h-84 sm:max-h-96 overflow-y-auto divide-y divide-gray-100 dark:divide-zinc-800/60">
            {loading ? (
              <div className="p-8 flex flex-col items-center justify-center text-center">
                <div className="w-6 h-6 border-2 border-zinc-500 border-t-white rounded-full animate-spin mb-2" />
                <p className="text-xs text-zinc-400">Memuat notifikasi...</p>
              </div>
            ) : displayedNotifications.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-zinc-800 flex items-center justify-center mx-auto mb-3 text-gray-400 dark:text-zinc-500">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                </div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">Tidak ada notifikasi</p>
                <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1 max-w-xs mx-auto">
                  {filter === 'unread'
                    ? 'Semua notifikasi sudah kamu baca.'
                    : 'Pembaruan rental dan pembayaran akan tampil di sini.'}
                </p>
              </div>
            ) : (
              displayedNotifications.map((notif) => {
                const isUnread = !notif.read_at
                const categoryConfig = getCategoryConfig(notif.category)

                return (
                  <div
                    key={notif.id}
                    onClick={() => handleItemClick(notif)}
                    className={`w-full text-left p-3.5 transition-colors flex items-start gap-3 relative group cursor-pointer ${
                      isUnread
                        ? 'bg-raised/70 hover:bg-raised'
                        : 'hover:bg-gray-50 dark:hover:bg-zinc-800/30'
                    }`}
                  >
                    {/* Category Icon */}
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border mt-0.5 ${categoryConfig.badgeClass}`}
                    >
                      {categoryConfig.icon}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 pr-6">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-zinc-500">
                          {categoryConfig.label}
                        </span>
                        <span className="text-gray-300 dark:text-zinc-600 text-[10px]">•</span>
                        <span className="text-[10px] text-gray-500 dark:text-zinc-400 font-mono">
                          {formatTimeAgo(notif.created_at)}
                        </span>
                      </div>

                      <h4
                        className={`text-xs leading-snug line-clamp-1 ${
                          isUnread
                            ? 'font-bold text-gray-950 dark:text-white'
                            : 'font-medium text-gray-700 dark:text-zinc-300'
                        }`}
                      >
                        {notif.title}
                      </h4>

                      <p className="text-xs text-gray-600 dark:text-zinc-400 line-clamp-2 mt-1 leading-relaxed">
                        {notif.message}
                      </p>
                    </div>

                    {/* Unread dot / Delete button */}
                    <div className="absolute top-3.5 right-3 flex items-center gap-1.5">
                      {isUnread && (
                        <span
                          className="w-2 h-2 rounded-full bg-danger shrink-0 group-hover:opacity-0 transition-opacity"
                          title="Belum dibaca"
                        />
                      )}
                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, notif.id)}
                        title="Hapus notifikasi"
                        className="w-6 h-6 rounded-md hover:bg-gray-200 dark:hover:bg-zinc-700 text-gray-400 hover:text-rose-500 transition-all opacity-0 group-hover:opacity-100 flex items-center justify-center"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* Konfirmasi hapus semua notifikasi (pengganti window.confirm) */}
      <ConfirmDialog
        isOpen={deleteAllConfirmOpen}
        onClose={() => setDeleteAllConfirmOpen(false)}
        onConfirm={handleDeleteAllConfirmed}
        loading={actionInProgress}
        title="Hapus Semua Notifikasi?"
        message="Semua riwayat notifikasi akan dihapus permanen. Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Ya, Hapus Semua"
        cancelLabel="Batal"
        confirmStyle="danger"
      />
    </div>
  )
}
