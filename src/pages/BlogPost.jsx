import { useEffect, useMemo, useState } from 'react'
import DOMPurify from 'dompurify'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { getArticleBySlug } from '../data/blog'
import { useLang } from '../context/LangContext'
import { useSEO }  from '../hooks/useSEO'

// Le contenu d'un article est du HTML saisi dans l'admin : on ne garde que la mise en forme
// de texte, pour qu'un compte admin compromis ne puisse pas injecter de script dans le site.
const HTML_ARTICLE = {
  ALLOWED_TAGS: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'a', 'img', 'hr'],
  ALLOWED_ATTR: ['href', 'src', 'alt', 'title'],
  ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|tel:|\/(?!\/))/i,
}

export default function BlogPost() {
  const { slug }  = useParams()
  const { lang }  = useLang()
  const [article, setArticle] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('blog_articles')
      .select('*')
      .eq('slug', slug)
      .eq('publie', true)
      .single()
      .then(({ data }) => {
        if (data) {
          setArticle({ ...data, _source: 'supabase' })
        } else {
          // Fallback sur l'article statique
          const statique = getArticleBySlug(slug)
          setArticle(statique ? { ...statique, _source: 'static' } : null)
        }
        setLoading(false)
      })
  }, [slug])

  const titre   = article?._source === 'static' && lang === 'en' && article.titreEn   ? article.titreEn   : article?.titre   ?? ''
  const contenu = article?._source === 'static' && lang === 'en' && article.contenuEn ? article.contenuEn : article?.contenu ?? ''
  const desc    = article?._source === 'static' && lang === 'en' && article.descriptionEn ? article.descriptionEn : article?.description ?? ''
  const contenuSur = useMemo(() => DOMPurify.sanitize(contenu, HTML_ARTICLE), [contenu])

  const blogSchema = article ? {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: titre,
    description: desc,
    image: `https://citadel-coaching.fr${article.image}`,
    datePublished: article.date,
    dateModified: article.updated_at ?? article.date,
    inLanguage: 'fr-FR',
    url: `https://citadel-coaching.fr/blog/${article.slug}`,
    mainEntityOfPage: { '@type': 'WebPage', '@id': `https://citadel-coaching.fr/blog/${article.slug}` },
    author: { '@type': 'Person', name: 'Bechir Majri', '@id': 'https://citadel-coaching.fr/#coach' },
    publisher: {
      '@type': 'Organization', name: 'Citadel Coaching', '@id': 'https://citadel-coaching.fr/#business',
      logo: { '@type': 'ImageObject', url: 'https://citadel-coaching.fr/photos/logo-citadel-2.png' },
    },
  } : null

  useSEO({
    title:          article ? `${titre} — Citadel Coaching` : 'Article — Citadel Coaching',
    description:    desc,
    canonical:      `https://citadel-coaching.fr/blog/${slug}`,
    image:          article ? `https://citadel-coaching.fr${article.image}` : undefined,
    structuredData: blogSchema,
  })

  const formaterDate = (iso) =>
    new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

  const retour = lang === 'fr' ? '← Retour au blog' : '← Back to blog'
  const cta    = lang === 'fr'
    ? { question: 'Envie de progresser avec un coach certifié ?', label: 'Réserver une séance — 90€' }
    : { question: 'Want to progress with a certified coach?',      label: 'Book a session — €90' }

  if (loading) return (
    <main className="pt-24 pb-20 bg-zinc-950 min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
    </main>
  )

  if (!article) return (
    <main className="pt-24 pb-20 bg-zinc-950 min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="section-title mb-4">{lang === 'fr' ? 'Article introuvable' : 'Article not found'}</h1>
        <Link to="/blog" className="btn-outline">← {lang === 'fr' ? 'Retour au blog' : 'Back to blog'}</Link>
      </div>
    </main>
  )

  return (
    <main className="pt-24 pb-16 bg-zinc-950 min-h-screen">
      <div className="container-site max-w-3xl">

        <Link to="/blog" className="text-zinc-500 hover:text-amber-400 text-sm font-heading uppercase tracking-wide transition-colors mb-6 inline-block">
          {retour}
        </Link>

        <img src={article.image} alt={titre} className="w-full h-48 sm:h-72 object-cover mb-6" />

        <p className="text-zinc-500 text-sm font-heading uppercase tracking-wide mb-3">
          {formaterDate(article.date)}
        </p>

        <h1 className="section-title text-2xl sm:text-3xl md:text-4xl mb-6">{titre}</h1>

        <div className="prose-article" dangerouslySetInnerHTML={{ __html: contenuSur }} />

        <div className="mt-10 p-5 md:p-6 border border-amber-500/30 bg-amber-500/5 text-center">
          <p className="font-heading uppercase tracking-wide text-white mb-3">{cta.question}</p>
          <Link to="/demande-coaching" className="btn-primary">{cta.label}</Link>
        </div>
      </div>
    </main>
  )
}
