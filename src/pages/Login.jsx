import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

export default function Login() {
  const { signIn, signOut } = useAuth()
  const navigate = useNavigate()
  const [email,       setEmail]       = useState('')
  const [password,    setPassword]    = useState('')
  const [erreur,      setErreur]      = useState('')
  const [loading,     setLoading]     = useState(false)
  const [resetMode,   setResetMode]   = useState(false)
  const [resetEnvoye, setResetEnvoye] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setErreur('')
    setLoading(true)
    const { data, error } = await signIn(email, password)
    if (error) { setErreur('Email ou mot de passe incorrect.'); setLoading(false); return }

    const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single()
    if (profile?.role === 'admin') { setLoading(false); navigate('/admin'); return }

    // Compte valide mais pas admin : on ferme la session et on ne dit rien de plus.
    await signOut()
    setLoading(false)
    setErreur('Email ou mot de passe incorrect.')
  }

  async function envoyerReset(e) {
    e.preventDefault()
    setErreur('')
    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'https://citadel-coaching.fr/reset-password',
    })
    setLoading(false)
    // Même réponse que l'adresse existe ou non, pour ne pas révéler les comptes.
    if (error && error.status === 429) setErreur('Trop de demandes. Réessayez dans quelques minutes.')
    else setResetEnvoye(true)
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">

        <div className="text-center mb-8">
          <img src="/photos/logo-citadel-2.png" alt="Citadel Coaching" className="h-10 w-auto mx-auto mb-6" />
          <h1 className="text-2xl font-heading font-bold text-white">
            {resetMode ? 'Mot de passe oublié' : 'Espace privé'}
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            {resetMode ? 'Entrez votre email pour recevoir un lien de réinitialisation.' : 'Réservé à l\'administration'}
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-7">

          {resetEnvoye ? (
            <div className="text-center">
              <p className="text-green-400 font-heading text-sm mb-2">✓ Email envoyé</p>
              <p className="text-zinc-500 text-xs mb-4">
                Si un compte existe pour cette adresse, un lien de réinitialisation vient d'être envoyé.
              </p>
              <button onClick={() => { setResetMode(false); setResetEnvoye(false) }}
                className="text-amber-400 text-sm hover:underline">
                ← Retour à la connexion
              </button>
            </div>

          ) : resetMode ? (
            <form onSubmit={envoyerReset} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-heading uppercase tracking-wide text-zinc-400 mb-1.5">Email</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors" />
              </div>
              {erreur && <p className="text-red-400 text-sm text-center">{erreur}</p>}
              <button type="submit" disabled={loading}
                className="btn-primary py-3 mt-1 disabled:opacity-50 disabled:cursor-not-allowed">
                {loading ? 'Envoi…' : 'Envoyer le lien'}
              </button>
              <button type="button" onClick={() => { setResetMode(false); setErreur('') }}
                className="text-zinc-500 text-sm hover:text-zinc-300 transition-colors text-center">
                ← Retour à la connexion
              </button>
            </form>

          ) : (
            <form onSubmit={submit} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-heading uppercase tracking-wide text-zinc-400 mb-1.5">Email</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors" />
              </div>
              <div>
                <label className="block text-xs font-heading uppercase tracking-wide text-zinc-400 mb-1.5">Mot de passe</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors" />
              </div>
              {erreur && <p className="text-red-400 text-sm text-center">{erreur}</p>}
              <button type="submit" disabled={loading}
                className="btn-primary py-3 mt-1 disabled:opacity-50 disabled:cursor-not-allowed">
                {loading ? 'Connexion…' : 'Se connecter'}
              </button>
              <button type="button" onClick={() => { setResetMode(true); setErreur('') }}
                className="text-zinc-500 text-xs hover:text-zinc-300 transition-colors text-center mt-1">
                Mot de passe oublié ?
              </button>
            </form>
          )}

        </div>
      </div>
    </div>
  )
}
