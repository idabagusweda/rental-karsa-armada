import React from 'react';

export default function AuthField({ 
  id, 
  label, 
  type = 'text', 
  value, 
  onChange, 
  onBlur, 
  error, 
  placeholder, 
  disabled,
  icon
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-300 mb-1.5 uppercase tracking-wider" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input 
          className={[
            'w-full px-4 py-3 rounded-xl border bg-zinc-800 text-white text-sm focus:outline-none transition-all',
            'placeholder:text-gray-400',
            icon ? 'pl-11' : '',
            error ? 'border-red-500 focus:border-red-400 focus:ring-red-500/20' : 'border-zinc-700 focus:border-zinc-300 focus:ring-white/20',
            'focus:ring-2'
          ].filter(Boolean).join(' ')} 
          id={id} 
          name={id} 
          placeholder={placeholder} 
          type={type} 
          value={value} 
          onChange={onChange}
          onBlur={onBlur}
          disabled={disabled}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500">
            {icon}
          </div>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} className="text-xs font-semibold text-red-400 mt-1.5 flex items-center gap-1" role="alert">
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
}
