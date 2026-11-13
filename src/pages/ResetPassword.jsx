import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function ResetPassword() {
  const navigate = useNavigate()
  const [pret,      setPret]      = useState(false)   // session PASSWORD_RECOVERY reçue
  const [password,  setPassword]  = useState('')
  const [confirm,   setConfirm]   = useState('')
  const [loading,   setLoading]   = useState(false)
  const [succes,    setSucces]    = useState(false)
  const [erreur,    setErreur]    = useState('')

  useEffect(() => {
    // Supabase SDK v2 : le fragment #access_token est lu automatiquement.
    // L'événement PASSWORD_RECOVERY signale que la session est prête.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setPret(true)
    })

    // Cas où la page est chargée alors que la session est déjà établie
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setPret(true)
    })

    return () => subscription.unsubscribe()
  }, [])

  async function submit(e) {
    e.preventDefault()
    setErreur('')

    if (password.length < 8) {
      setErreur('Le mot de passe doit contenir au moins 8 caractères.')
      return
    }
    if (password !== confirm) {
      setErreur('Les deux mots de passe ne correspondent pas.')
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password })
    setLoading(false)

    if (error) {
      setErreur('Erreur : ' + error.message)
    } else {
      setSucces(true)
      setTimeout(() => navigate('/login'), 3000)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">

        <div className="text-center mb-8">
          <img src="/photos/logo-citadel-2.png" alt="Citadel Coaching" className="h-10 w-auto mx-auto mb-6" />
          <h1 className="text-2xl font-heading font-bold text-white">Nouveau mot de passe</h1>
          <p className="text-zinc-500 text-sm mt-1">Choisissez un mot de passe sécurisé.</p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-7">

          {succes ? (
            <div className="text-center">
              <p className="text-green-400 font-heading text-sm mb-2">✓ Mot de passe mis à jour</p>
              <p className="text-zinc-500 text-xs">Redirection vers la connexion…</p>
            </div>

          ) : !pret ? (
            <div className="flex flex-col items-center gap-3 py-4">
              <div className="w-7 h-7 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
              <p className="text-zinc-500 text-sm text-center">
                Vérification du lien de réinitialisation…
              </p>
              <p className="text-zinc-600 text-xs text-center mt-1">
                Si rien ne s'affiche après quelques secondes, le lien a peut-être expiré.{' '}
                <button onClick={() => navigate('/login')} className="text-amber-400 hover:underline">
                  Retour à la connexion
                </button>
              </p>
            </div>

          ) : (
            <form onSubmit={submit} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-heading uppercase tracking-wide text-zinc-400 mb-1.5">
                  Nouveau mot de passe
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="8 caractères minimum"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-heading uppercase tracking-wide text-zinc-400 mb-1.5">
                  Confirmer le mot de passe
                </label>
                <input
                  type="password"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  required
                  autoComplete="new-password"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
                />
              </div>

              {erreur && <p className="text-red-400 text-sm text-center">{erreur}</p>}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary py-3 mt-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Mise à jour…' : 'Réinitialiser le mot de passe'}
              </button>
            </form>
          )}
        </div>

      </div>
    </div>
  )
}
