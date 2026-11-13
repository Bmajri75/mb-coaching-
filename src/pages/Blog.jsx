import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { ARTICLES } from '../data/blog'
import { useLang } from '../context/LangContext'
import { useSEO }  from '../hooks/useSEO'

const TEXTS = {
  fr: { surtitre: 'Conseils & techniques', titre: 'Le Blog', description: 'MMA, Muay Thai, BJJ — articles pratiques rédigés par un coach certifié.', lire: 'Lire l\'article →' },
  en: { surtitre: 'Tips & techniques',     titre: 'Blog',    description: 'MMA, Muay Thai, BJJ — practical articles written by a certified coach.',   lire: 'Read article →'  },
}

export default function Blog() {
  const { lang } = useLang()
  const tx       = TEXTS[lang]
  const [articles, setArticles] = useState([])
  const [loading,  setLoading]  = useState(true)

  useSEO({
    title:       lang === 'fr' ? 'Blog MMA Paris — Conseils Coach Certifié | Citadel Coaching' : 'MMA Blog Paris — Tips from a Certified Coach | Citadel Coaching',
    description: lang === 'fr' ? 'Articles pratiques sur le MMA, Muay Thai et BJJ rédigés par Bechir Majri, coach certifié BPJEPS et ancien combattant professionnel à Paris.' : 'Practical articles on MMA, Muay Thai and BJJ by Bechir Majri, BPJEPS certified coach and former professional fighter in Paris.',
    canonical:   'https://citadel-coaching.fr/blog',
  })

  useEffect(() => {
    const tousStatiques = ARTICLES.map(a => ({
      slug:        a.slug,
      titre:       lang === 'en' && a.titreEn ? a.titreEn : a.titre,
      description: lang === 'en' && a.descriptionEn ? a.descriptionEn : a.description,
      date:        a.date,
      image:       a.image,
    }))

    supabase
      .from('blog_articles')
      .select('slug, titre, description, date, image')
      .eq('publie', true)
      .order('date', { ascending: false })
      .then(({ data }) => {
        const supabaseArticles = data ?? []
        const supabaseSlugs = new Set(supabaseArticles.map(a => a.slug))
        const statiques = tousStatiques.filter(a => !supabaseSlugs.has(a.slug))
        const tous = [...supabaseArticles, ...statiques]
          .sort((a, b) => new Date(b.date) - new Date(a.date))
        setArticles(tous)
        setLoading(false)
      })
      .catch(() => {
        // Supabase inaccessible — affiche uniquement les articles statiques
        setArticles(tousStatiques.sort((a, b) => new Date(b.date) - new Date(a.date)))
        setLoading(false)
      })
  }, [lang])

  const formaterDate = (iso) =>
    new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <main className="pt-24 pb-16 bg-zinc-950 min-h-screen">
      <div className="container-site">

        <div className="text-center mb-8 md:mb-12">
          <p className="text-amber-400 font-heading uppercase tracking-widest text-sm mb-2">{tx.surtitre}</p>
          <h1 className="section-title">{tx.titre}</h1>
          <span className="section-divider mx-auto" />
          <p className="text-zinc-400 max-w-xl mx-auto text-sm mt-2">{tx.description}</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 md:gap-8">
            {articles.map(a => (
              <Link key={a.slug} to={`/blog/${a.slug}`}
                className="card group overflow-hidden flex flex-col hover:border-amber-500/50 transition-colors">
                <div className="h-44 sm:h-52 overflow-hidden">
                  <img src={a.image} alt={a.titre} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                </div>
                <div className="p-5 flex flex-col flex-1 gap-2">
                  <p className="text-zinc-600 text-xs font-heading uppercase tracking-wide">{formaterDate(a.date)}</p>
                  <h2 className="font-heading font-semibold text-base sm:text-lg uppercase tracking-wide text-white group-hover:text-amber-400 transition-colors">{a.titre}</h2>
                  <p className="text-zinc-400 text-sm flex-1">{a.description}</p>
                  <span className="text-amber-400 text-sm font-heading uppercase tracking-wide mt-1">{tx.lire}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
