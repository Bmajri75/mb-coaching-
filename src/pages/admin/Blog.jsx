import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminLayout from '../../components/AdminLayout'
import { supabase } from '../../lib/supabase'

export default function AdminBlog() {
  const navigate = useNavigate()
  const [articles, setArticles] = useState([])
  const [loading,  setLoading]  = useState(true)

  async function charger() {
    const { data } = await supabase
      .from('blog_articles')
      .select('id, slug, titre, date, publie, created_at')
      .order('date', { ascending: false })
    setArticles(data ?? [])
    setLoading(false)
  }

  useEffect(() => { charger() }, [])

  async function supprimer(id, titre) {
    if (!window.confirm(`Supprimer définitivement "${titre}" ?`)) return
    await supabase.from('blog_articles').delete().eq('id', id)
    await charger()
  }

  async function togglePublie(id, publie) {
    await supabase.from('blog_articles').update({ publie: !publie }).eq('id', id)
    await charger()
  }

  return (
    <AdminLayout>
      <div className="p-4 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <h1 className="text-2xl font-heading font-bold">Articles Blog</h1>
          <button onClick={() => navigate('/admin/blog/nouveau')}
            className="btn-primary text-sm py-2 px-4">
            + Nouvel article
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : articles.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-zinc-500 text-sm mb-4">Aucun article encore. Créez votre premier article.</p>
            <button onClick={() => navigate('/admin/blog/nouveau')} className="btn-primary text-sm">
              + Créer un article
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {articles.map(a => (
              <div key={a.id} className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 flex flex-wrap items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-heading font-semibold text-white truncate">{a.titre}</p>
                  <p className="text-zinc-500 text-xs mt-0.5">
                    {new Date(a.date).toLocaleDateString('fr-FR')} · /{a.slug}
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <button
                    onClick={() => togglePublie(a.id, a.publie)}
                    className={`text-xs font-semibold px-2.5 py-1 rounded border transition-colors ${
                      a.publie
                        ? 'bg-green-500/10 text-green-400 border-green-500/20 hover:bg-green-500/20'
                        : 'bg-zinc-800 text-zinc-500 border-zinc-700 hover:border-zinc-500'
                    }`}
                  >
                    {a.publie ? 'Publié' : 'Brouillon'}
                  </button>
                  <button onClick={() => navigate(`/admin/blog/${a.id}`)}
                    className="text-xs text-amber-400 hover:underline">
                    Modifier
                  </button>
                  <button onClick={() => supprimer(a.id, a.titre)}
                    className="text-xs text-red-500 hover:text-red-400">
                    Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
