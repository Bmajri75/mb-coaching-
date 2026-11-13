import { useEffect } from 'react'

export function useSEO({ title, description, canonical, image, structuredData }) {
  useEffect(() => {
    document.title = title

    const set = (sel, attr, val) => {
      const el = document.querySelector(sel)
      if (el && val) el.setAttribute(attr, val)
    }

    set('meta[name="description"]',       'content', description)
    set('meta[property="og:title"]',      'content', title)
    set('meta[property="og:description"]','content', description)
    set('meta[property="og:url"]',        'content', canonical)
    set('meta[name="twitter:title"]',     'content', title)
    set('meta[name="twitter:description"]','content', description)

    if (canonical) set('link[rel="canonical"]', 'href', canonical)

    if (image) {
      set('meta[property="og:image"]',       'content', image)
      set('meta[name="twitter:image"]',      'content', image)
    }

    if (structuredData) {
      let sd = document.querySelector('script[data-page-schema]')
      if (!sd) {
        sd = document.createElement('script')
        sd.type = 'application/ld+json'
        sd.setAttribute('data-page-schema', '')
        document.head.appendChild(sd)
      }
      sd.textContent = JSON.stringify(structuredData)
    }

    return () => {
      const sd = document.querySelector('script[data-page-schema]')
      if (sd) sd.remove()
    }
  }, [title, description, canonical, image, structuredData])
}
