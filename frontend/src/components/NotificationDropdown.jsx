import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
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
        className="relative rounded-lg p-2.5 text-gray-300 transition-colors hover:bg-zinc-800 hover:text-white"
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
          <span className="absolute -top-1 -right-1 min-w-5 h-5 bg-danger text-black text-3xs font-bold flex items-center justify-center rounded-full border-2 border-black px-1 shadow-sm">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel — dipindah ke document.body lewat portal.
          Header navbar memakai backdrop-blur sehingga menjadi containing block
          untuk position:fixed; tanpa portal, popover ikut terkurung header. */}
      {isOpen && createPortal(
        <div className="fixed inset-x-4 top-[calc(var(--navbar-height)+0.25rem)] z-[60] max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-2xl border border-line bg-card py-3 shadow-2xl animate-fadeIn sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-line px-4 pb-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-ink">Notifikasi</h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-3xs font-bold bg-danger-soft text-danger border border-danger/30">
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
                  className="flex items-center gap-1 rounded-lg p-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-raised hover:text-ink sm:p-2"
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
                  className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-raised hover:text-danger"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-2 border-b border-line px-4 py-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                filter === 'all'
                  ? 'bg-white text-black shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Semua ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                filter === 'unread'
                  ? 'bg-white text-black shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Belum Dibaca ({unreadCount})
            </button>
          </div>

          {/* Body: Notifications List */}
          <div className="max-h-84 divide-y divide-line overflow-y-auto sm:max-h-96">
            {loading ? (
              <div className="p-8 flex flex-col items-center justify-center text-center">
                <div className="w-6 h-6 border-2 border-zinc-500 border-t-white rounded-full animate-spin mb-2" />
                <p className="text-xs text-zinc-400">Memuat notifikasi...</p>
              </div>
            ) : displayedNotifications.length === 0 ? (
              <div className="p-8 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-raised text-ink-muted">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                </div>
                <p className="text-sm font-semibold text-ink">Tidak ada notifikasi</p>
                <p className="mx-auto mt-1 max-w-xs text-xs text-ink-muted">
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
                        : 'hover:bg-raised/50'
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
                        <span className="text-3xs font-bold uppercase tracking-wider text-ink-muted">
                          {categoryConfig.label}
                        </span>
                        <span className="text-3xs text-line-strong">•</span>
                        <span className="font-mono text-3xs text-ink-muted">
                          {formatTimeAgo(notif.created_at)}
                        </span>
                      </div>

                      <h4
                        className={`text-xs leading-snug line-clamp-1 ${
                          isUnread
                            ? 'font-bold text-ink'
                            : 'font-medium text-ink-secondary'
                        }`}
                      >
                        {notif.title}
                      </h4>

                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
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
                        className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted opacity-0 transition-all hover:bg-raised hover:text-danger group-hover:opacity-100 sm:h-6 sm:w-6"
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
        </div>,
        document.body,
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
