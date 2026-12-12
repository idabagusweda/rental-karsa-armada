import '@testing-library/jest-dom/vitest'

// jsdom tidak punya matchMedia; komponen yang memakainya (prefers-reduced-motion,
// slider) akan throw tanpa stub ini.
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })
}
