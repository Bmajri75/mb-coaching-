-- ================================================================
-- Durcissement des règles d'accès (RLS)
--
-- Le site n'a plus qu'un seul type de compte : l'administrateur.
-- Les visiteurs peuvent lire les articles publiés et envoyer une
-- demande de coaching, rien d'autre.
--
-- Failles corrigées :
--   * profiles : chacun pouvait créer ou modifier sa propre ligne, donc
--     se donner le rôle admin ;
--   * blog_articles : tout compte connecté avait tous les droits ;
--   * coach_invitations : e-mails et jetons lisibles par tout le monde ;
--   * droits de table (TRUNCATE, etc.) accordés par défaut aux visiteurs.
--
-- Ce script repart de zéro pour les règles : il peut être rejoué.
-- ================================================================

-- ----------------------------------------------------------------
-- 1. is_admin() hors du schéma exposé par l'API
--    (dans `public`, elle était appelable par n'importe qui via /rpc)
-- ----------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = (SELECT auth.uid()) AND role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;

-- ----------------------------------------------------------------
-- 2. Suppression de toutes les règles existantes
-- ----------------------------------------------------------------
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT tablename, policyname FROM pg_policies WHERE schemaname = 'public' LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
END $$;

DROP FUNCTION IF EXISTS public.is_admin();

-- L'espace coach n'existe plus : plus personne ne dépose de photo.
-- (Le bucket reste public en lecture par URL directe.)
DROP POLICY IF EXISTS "Coach upload own photo"   ON storage.objects;
DROP POLICY IF EXISTS "Coach update own photo"   ON storage.objects;
DROP POLICY IF EXISTS "Public read coach photos" ON storage.objects;

-- ----------------------------------------------------------------
-- 3. RLS actif partout
-- ----------------------------------------------------------------
ALTER TABLE public.profiles               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_articles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coaching_requests      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coaches                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coach_invitations      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.request_assignments    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.request_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_notes            ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------
-- 4. Droits de table : le strict nécessaire
--    (deuxième barrière, indépendante des règles RLS)
-- ----------------------------------------------------------------
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- Visiteur
GRANT SELECT ON public.blog_articles     TO anon;
GRANT INSERT ON public.coaching_requests TO anon;

-- Compte connecté (les règles RLS réservent ensuite tout à l'admin)
GRANT SELECT                         ON public.profiles               TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.blog_articles          TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.coaching_requests      TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.coaches                TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.coach_invitations      TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.request_assignments    TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.request_status_history TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_notes            TO authenticated;

-- ----------------------------------------------------------------
-- 5. profiles — lecture de sa propre ligne, et c'est tout.
--    Aucune règle INSERT / UPDATE / DELETE : un rôle ne se change
--    que depuis le tableau de bord Supabase (SQL Editor).
-- ----------------------------------------------------------------
CREATE POLICY "profil : lecture de sa propre ligne" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()));

-- ----------------------------------------------------------------
-- 6. blog_articles
-- ----------------------------------------------------------------
CREATE POLICY "blog : lecture publique des articles publiés" ON public.blog_articles
  FOR SELECT TO anon, authenticated
  USING (publie = true);

CREATE POLICY "blog : gestion par l'admin" ON public.blog_articles
  FOR ALL TO authenticated
  USING (private.is_admin())
  WITH CHECK (private.is_admin());

-- ----------------------------------------------------------------
-- 7. coaching_requests — le formulaire public peut seulement AJOUTER
--    une demande neuve, consentie, aux champs de taille raisonnable.
-- ----------------------------------------------------------------
CREATE POLICY "demandes : envoi par le formulaire public" ON public.coaching_requests
  FOR INSERT TO anon, authenticated
  WITH CHECK (
        consentement = true
    AND statut = 'nouvelle_demande'
    AND preferred_coach_id IS NULL
    AND char_length(prenom)     BETWEEN 1 AND 100
    AND char_length(nom)        BETWEEN 1 AND 100
    AND char_length(email)      BETWEEN 3 AND 254
    AND email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    AND char_length(discipline) BETWEEN 1 AND 60
    AND char_length(ville)      BETWEEN 1 AND 100
    AND coalesce(char_length(telephone), 0)      <= 30
    AND coalesce(char_length(objectif), 0)       <= 300
    AND coalesce(char_length(niveau), 0)         <= 60
    AND coalesce(char_length(disponibilites), 0) <= 300
    AND coalesce(char_length(commentaire), 0)    <= 2000
  );

CREATE POLICY "demandes : lecture par l'admin" ON public.coaching_requests
  FOR SELECT TO authenticated
  USING (private.is_admin());

CREATE POLICY "demandes : modification par l'admin" ON public.coaching_requests
  FOR UPDATE TO authenticated
  USING (private.is_admin())
  WITH CHECK (private.is_admin());

CREATE POLICY "demandes : suppression par l'admin" ON public.coaching_requests
  FOR DELETE TO authenticated
  USING (private.is_admin());

-- ----------------------------------------------------------------
-- 8. Tables de l'ancien espace coach : admin uniquement
-- ----------------------------------------------------------------
CREATE POLICY "coachs : admin uniquement" ON public.coaches
  FOR ALL TO authenticated
  USING (private.is_admin()) WITH CHECK (private.is_admin());

CREATE POLICY "invitations : admin uniquement" ON public.coach_invitations
  FOR ALL TO authenticated
  USING (private.is_admin()) WITH CHECK (private.is_admin());

CREATE POLICY "assignations : admin uniquement" ON public.request_assignments
  FOR ALL TO authenticated
  USING (private.is_admin()) WITH CHECK (private.is_admin());

CREATE POLICY "historique : admin uniquement" ON public.request_status_history
  FOR ALL TO authenticated
  USING (private.is_admin()) WITH CHECK (private.is_admin());

CREATE POLICY "notes : admin uniquement" ON public.admin_notes
  FOR ALL TO authenticated
  USING (private.is_admin()) WITH CHECK (private.is_admin());
