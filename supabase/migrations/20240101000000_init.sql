-- ================================================================
-- 0. HELPER is_admin() — SECURITY DEFINER évite la récursion RLS
-- ================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- ================================================================
-- 1. profiles
-- ================================================================
CREATE TABLE public.profiles (
  id         uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role       text NOT NULL CHECK (role IN ('admin', 'coach', 'client')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR is_admin());

CREATE POLICY "profiles_insert" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR is_admin())
  WITH CHECK (auth.uid() = id OR is_admin());

-- ================================================================
-- 2. coaches
-- ================================================================
CREATE TABLE public.coaches (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  prenom                text,
  nom                   text,
  bio                   text,
  discipline_principale text,
  disciplines_sec       text[]  NOT NULL DEFAULT '{}',
  zones                 text[]  NOT NULL DEFAULT '{}',
  experience            text,
  diplome               text,
  num_carte_pro         text,
  expiration_carte_pro  date,
  statut_verification   text NOT NULL DEFAULT 'en_attente'
                          CHECK (statut_verification IN ('en_attente','verifie','expire','suspendu')),
  is_published          boolean NOT NULL DEFAULT false,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.coaches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "coaches_select_published" ON public.coaches
  FOR SELECT USING (is_published = true);

CREATE POLICY "coaches_select_own" ON public.coaches
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "coaches_select_admin" ON public.coaches
  FOR SELECT USING (is_admin());

CREATE POLICY "coaches_insert_own" ON public.coaches
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "coaches_update_own" ON public.coaches
  FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "coaches_update_admin" ON public.coaches
  FOR UPDATE USING (is_admin()) WITH CHECK (is_admin());

-- ================================================================
-- 3. coach_invitations
-- ================================================================
CREATE TABLE public.coach_invitations (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email      text NOT NULL,
  token      uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  created_by uuid NOT NULL REFERENCES auth.users(id),
  is_used    boolean     NOT NULL DEFAULT false,
  used_at    timestamptz,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '48 hours'),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.coach_invitations ENABLE ROW LEVEL SECURITY;

-- SELECT ouvert : le token UUID est le secret (impossible à deviner)
-- Nécessaire pour Activation.jsx qui vérifie avant d'être connecté
CREATE POLICY "invitations_select_all" ON public.coach_invitations
  FOR SELECT USING (true);

CREATE POLICY "invitations_insert_admin" ON public.coach_invitations
  FOR INSERT WITH CHECK (is_admin());

-- Le coach fraîchement créé marque l'invitation comme utilisée
CREATE POLICY "invitations_update_auth" ON public.coach_invitations
  FOR UPDATE USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- ================================================================
-- 4. coaching_requests
-- ================================================================
CREATE TABLE public.coaching_requests (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prenom         text        NOT NULL,
  nom            text        NOT NULL,
  email          text        NOT NULL,
  telephone      text,
  discipline     text        NOT NULL,
  ville          text        NOT NULL,
  objectif       text,
  niveau         text,
  disponibilites text,
  commentaire    text,
  consentement   boolean     NOT NULL DEFAULT false,
  statut         text NOT NULL DEFAULT 'nouvelle_demande'
                   CHECK (statut IN (
                     'nouvelle_demande','envoyee_coach','acceptee_coach',
                     'refusee_coach','refusee_admin','confirmee','realisee','annulee'
                   )),
  created_at     timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.coaching_requests ENABLE ROW LEVEL SECURITY;

-- Formulaire public (anon) peut insérer
CREATE POLICY "requests_insert_anon" ON public.coaching_requests
  FOR INSERT WITH CHECK (true);

CREATE POLICY "requests_select_admin" ON public.coaching_requests
  FOR SELECT USING (is_admin());

-- Coach voit uniquement ses demandes assignées
-- (requis pour le join coaching_requests(*) dans CoachRequests.jsx)
CREATE POLICY "requests_select_coach" ON public.coaching_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.request_assignments ra
      WHERE ra.request_id = public.coaching_requests.id
        AND ra.coach_id = auth.uid()
    )
  );

CREATE POLICY "requests_update_admin" ON public.coaching_requests
  FOR UPDATE USING (is_admin()) WITH CHECK (is_admin());

-- Coach accepte/refuse via CoachRequests.jsx
CREATE POLICY "requests_update_coach" ON public.coaching_requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.request_assignments ra
      WHERE ra.request_id = public.coaching_requests.id
        AND ra.coach_id = auth.uid()
    )
  );

-- ================================================================
-- 5. request_assignments
-- ================================================================
-- coach_id référence coaches(user_id) UNIQUE → PostgREST résout
-- le join select('*, coaches(prenom, nom)') dans RequestDetail.jsx
CREATE TABLE public.request_assignments (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id     uuid NOT NULL REFERENCES public.coaching_requests(id) ON DELETE CASCADE,
  coach_id       uuid NOT NULL REFERENCES public.coaches(user_id),
  assigned_by    uuid NOT NULL REFERENCES auth.users(id),
  assigned_at    timestamptz NOT NULL DEFAULT now(),
  coach_response text CHECK (coach_response IN ('accepted','refused')),
  coach_note     text,
  responded_at   timestamptz
);

ALTER TABLE public.request_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assignments_select_admin" ON public.request_assignments
  FOR SELECT USING (is_admin());

CREATE POLICY "assignments_select_coach" ON public.request_assignments
  FOR SELECT USING (coach_id = auth.uid());

CREATE POLICY "assignments_insert_admin" ON public.request_assignments
  FOR INSERT WITH CHECK (is_admin());

-- Coach répond (coach_response, coach_note, responded_at)
CREATE POLICY "assignments_update_coach" ON public.request_assignments
  FOR UPDATE USING (coach_id = auth.uid())
  WITH CHECK (coach_id = auth.uid());

-- ================================================================
-- 6. request_status_history
-- ================================================================
CREATE TABLE public.request_status_history (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id  uuid NOT NULL REFERENCES public.coaching_requests(id) ON DELETE CASCADE,
  old_status  text,
  new_status  text NOT NULL,
  changed_by  uuid NOT NULL REFERENCES auth.users(id),
  note        text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.request_status_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "history_admin_only" ON public.request_status_history
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- ================================================================
-- 7. admin_notes
-- ================================================================
CREATE TABLE public.admin_notes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id  uuid NOT NULL REFERENCES public.coaching_requests(id) ON DELETE CASCADE,
  admin_id    uuid NOT NULL REFERENCES auth.users(id),
  note        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_notes_admin_only" ON public.admin_notes
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- ================================================================
-- 8. Compte admin initial
-- ================================================================
INSERT INTO public.profiles (id, role)
VALUES ('89e25900-4841-4b2d-acd7-916639ceaf59', 'admin')
ON CONFLICT (id) DO NOTHING;
