import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import AdminLayout from '../../components/AdminLayout'
import { supabase } from '../../lib/supabase'

const PHOTOS_DISPO = [
  '/photos/image_coaching.png',
  '/photos/coaching-avant-combat.jpg',
  '/photos/fight-mma.jpg',
  '/photos/fight-kick.jpg',
  '/photos/fight-ground.jpg',
  '/photos/coach-gi.jpg',
  '/photos/coach-entree-bw.jpg',
  '/photos/hero-entree.jpg',
  '/photos/champions-ufc.jpg',
  '/photos/victoire-cage.jpg',
]

function slugify(str) {
  return str
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const VIDE = {
  titre: '', slug: '', description: '', date: new Date().toISOString().slice(0, 10),
  image: '/photos/coaching-avant-combat.jpg', contenu: '', publie: false,
}

export default function AdminBlogEditor() {
  const { id }     = useParams()
  const navigate   = useNavigate()
  const estNouveau = !id

  const [form,    setForm]    = useState(VIDE)
  const [loading, setLoading] = useState(!estNouveau)
  const [saving,  setSaving]  = useState(false)
  const [msg,     setMsg]     = useState('')
  const [slugAuto, setSlugAuto] = useState(true)

  useEffect(() => {
    if (estNouveau) return
    supabase.from('blog_articles').select('*').eq('id', id).single()
      .then(({ data }) => {
        if (data) { setForm(data); setSlugAuto(false) }
        setLoading(false)
      })
  }, [id])

  function change(e) {
    const { name, value, type, checked } = e.target
    const val = type === 'checkbox' ? checked : value
    setForm(f => {
      const next = { ...f, [name]: val }
      if (name === 'titre' && slugAuto) next.slug = slugify(value)
      return next
    })
  }

  function changeSlug(e) {
    setSlugAuto(false)
    setForm(f => ({ ...f, slug: slugify(e.target.value) }))
  }

  async function sauvegarder(e) {
    e.preventDefault()
    if (!form.titre.trim() || !form.slug.trim() || !form.contenu.trim()) {
      setMsg('Titre, slug et contenu sont obligatoires.')
      return
    }
    setSaving(true)
    setMsg('')

    const payload = {
      titre:       form.titre,
      slug:        form.slug,
      description: form.description,
      date:        form.date,
      image:       form.image,
      contenu:     form.contenu,
      publie:      form.publie,
      updated_at:  new Date().toISOString(),
    }

    let error
    if (estNouveau) {
      ;({ error } = await supabase.from('blog_articles').insert([payload]))
    } else {
      ;({ error } = await supabase.from('blog_articles').update(payload).eq('id', id))
    }

    setSaving(false)
    if (error) {
      setMsg('Erreur : ' + error.message)
    } else {
      navigate('/admin/blog')
    }
  }

  if (loading) return (
    <AdminLayout>
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    </AdminLayout>
  )

  return (
    <AdminLayout>
      <div className="p-4 md:p-8 max-w-3xl">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => navigate('/admin/blog')}
            className="text-zinc-500 hover:text-white text-sm flex items-center gap-1">
            ← Retour
          </button>
          <h1 className="text-xl font-heading font-bold">
            {estNouveau ? 'Nouvel article' : 'Modifier l\'article'}
          </h1>
        </div>

        <form onSubmit={sauvegarder} className="flex flex-col gap-5">

          {/* Titre */}
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5 font-heading uppercase tracking-wide">Titre *</label>
            <input name="titre" value={form.titre} onChange={change} required placeholder="Ex : Comment progresser en BJJ rapidement"
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors" />
          </div>

          {/* Slug */}
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5 font-heading uppercase tracking-wide">
              Slug (URL) *
              <span className="text-zinc-600 normal-case ml-2">citadel-coaching.fr/blog/<strong className="text-zinc-400">{form.slug || '...'}</strong></span>
            </label>
            <input value={form.slug} onChange={changeSlug} required placeholder="ex-de-slug-url"
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors font-mono" />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5 font-heading uppercase tracking-wide">Description courte <span className="text-zinc-600 normal-case">(affichée sur la carte blog + SEO)</span></label>
            <textarea name="description" value={form.description} onChange={change} rows={2} placeholder="Une ou deux phrases résumant l'article…"
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors resize-none" />
          </div>

          {/* Date + publie */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5 font-heading uppercase tracking-wide">Date</label>
              <input type="date" name="date" value={form.date} onChange={change}
                className="bg-zinc-900 border border-zinc-700 rounded px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors" />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" name="publie" checked={form.publie} onChange={change}
                  className="accent-amber-400 w-4 h-4" />
                <span className="text-sm text-zinc-300">Publier cet article</span>
              </label>
            </div>
          </div>

          {/* Image */}
          <div>
            <label className="block text-xs text-zinc-400 mb-2 font-heading uppercase tracking-wide">Image de couverture</label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-2">
              {PHOTOS_DISPO.map(p => (
                <button key={p} type="button" onClick={() => setForm(f => ({ ...f, image: p }))}
                  className={`relative h-16 overflow-hidden rounded border-2 transition-colors ${
                    form.image === p ? 'border-amber-500' : 'border-zinc-700 hover:border-zinc-500'
                  }`}>
                  <img src={p} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
            <input name="image" value={form.image} onChange={change} placeholder="/photos/ma-photo.jpg"
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-2 text-xs text-zinc-400 focus:outline-none focus:border-amber-500 font-mono" />
          </div>

          {/* Contenu HTML */}
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5 font-heading uppercase tracking-wide">
              Contenu * <span className="text-zinc-600 normal-case">(HTML — utilisez &lt;h2&gt;, &lt;p&gt;, &lt;ul&gt;&lt;li&gt;, &lt;strong&gt;)</span>
            </label>
            <textarea name="contenu" value={form.contenu} onChange={change} rows={20}
              placeholder={`<h2>Titre de section</h2>\n<p>Votre paragraphe ici...</p>\n\n<h2>Deuxième section</h2>\n<ul>\n  <li><strong>Point important</strong> — explication</li>\n  <li>Autre point</li>\n</ul>`}
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors resize-y font-mono leading-relaxed" />
          </div>

          {msg && <p className={`text-sm ${msg.startsWith('Erreur') ? 'text-red-400' : 'text-green-400'}`}>{msg}</p>}

          <div className="flex gap-3">
            <button type="submit" disabled={saving}
              className="btn-primary py-3 px-8 disabled:opacity-50">
              {saving ? 'Sauvegarde…' : estNouveau ? 'Créer l\'article' : 'Sauvegarder'}
            </button>
            {!estNouveau && form.publie && (
              <a href={`/blog/${form.slug}`} target="_blank" rel="noopener noreferrer"
                className="btn-outline py-3 px-6 text-sm">
                Voir l'article ↗
              </a>
            )}
          </div>

        </form>
      </div>
    </AdminLayout>
  )
}
