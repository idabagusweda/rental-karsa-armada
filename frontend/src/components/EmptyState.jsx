import { Link } from 'react-router-dom'

export default function EmptyState({ 
  icon = 'inbox', 
  title, 
  message, 
  ctaText, 
  ctaLink, 
  ctaOnClick,
  className = '' 
}) {
  const icons = {
    inbox: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
    ),
    cart: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
    ),
    search: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    ),
    document: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    ),
    clock: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    )
  }

  const renderCTA = () => {
    if (!ctaText) return null

    const buttonClass = "bg-white text-black hover:bg-zinc-200 px-8 py-3.5 rounded-xl font-semibold transition-colors shadow-sm inline-block"

    if (ctaLink) {
      return (
        <Link to={ctaLink} className={buttonClass}>
          {ctaText}
        </Link>
      )
    }

    if (ctaOnClick) {
      return (
        <button onClick={ctaOnClick} className={buttonClass}>
          {ctaText}
        </button>
      )
    }

    return null
  }

  return (
    <div className={`flex flex-col items-center justify-center py-20 px-4 text-center ${className}`}>
      <div className="w-24 h-24 bg-zinc-800 text-gray-500 rounded-full flex items-center justify-center mb-6">
        <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          {icons[icon] || icons.inbox}
        </svg>
      </div>
      
      {title && (
        <h2 className="text-2xl font-extrabold text-white mb-2">{title}</h2>
      )}
      
      {message && (
        <p className="text-gray-400 font-medium mb-8 max-w-md">{message}</p>
      )}
      
      {renderCTA()}
    </div>
  )
}
