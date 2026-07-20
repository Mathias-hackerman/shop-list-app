-- =====================================================================
-- COMPLETE AND RECURSION-FREE ROW LEVEL SECURITY (RLS) POLICIES FOR SUPABASE
-- Run this script in the Supabase SQL Editor to configure all tables.
-- =====================================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shopping_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shopping_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.list_shares ENABLE ROW LEVEL SECURITY;

-- Clean up any existing policies to prevent conflicts
DROP POLICY IF EXISTS "Profiles allow select for authenticated" ON public.profiles;
DROP POLICY IF EXISTS "Profiles allow insert for authenticated owner" ON public.profiles;
DROP POLICY IF EXISTS "Profiles allow update for owner" ON public.profiles;
DROP POLICY IF EXISTS "Permitir leitura de perfis por usuários autenticados" ON public.profiles;

DROP POLICY IF EXISTS "Lists select for owner or guest" ON public.shopping_lists;
DROP POLICY IF EXISTS "Lists insert for owner" ON public.shopping_lists;
DROP POLICY IF EXISTS "Lists update for owner" ON public.shopping_lists;
DROP POLICY IF EXISTS "Lists delete for owner" ON public.shopping_lists;
DROP POLICY IF EXISTS "Permitir leitura de listas pelo dono ou convidados" ON public.shopping_lists;

DROP POLICY IF EXISTS "Items select for list participants" ON public.shopping_items;
DROP POLICY IF EXISTS "Items insert for list participants" ON public.shopping_items;
DROP POLICY IF EXISTS "Items update for list participants" ON public.shopping_items;
DROP POLICY IF EXISTS "Items delete for list participants" ON public.shopping_items;
DROP POLICY IF EXISTS "Permitir leitura de itens da lista por participantes" ON public.shopping_items;
DROP POLICY IF EXISTS "Permitir inserção de itens por participantes" ON public.shopping_items;
DROP POLICY IF EXISTS "Permitir atualização de itens por participantes" ON public.shopping_items;
DROP POLICY IF EXISTS "Permitir deleção de itens por participantes" ON public.shopping_items;

DROP POLICY IF EXISTS "Shares select for authenticated" ON public.list_shares;
DROP POLICY IF EXISTS "Shares insert for owner" ON public.list_shares;
DROP POLICY IF EXISTS "Shares delete for owner or shared user" ON public.list_shares;
DROP POLICY IF EXISTS "Permitir leitura de compartilhamentos pelos participantes" ON public.list_shares;
DROP POLICY IF EXISTS "Permitir inserção de compartilhamento pelo dono da lista" ON public.list_shares;
DROP POLICY IF EXISTS "Permitir deleção de compartilhamentos pelo dono ou participante" ON public.list_shares;


-- =====================================================================
-- 1. POLICIES FOR public.profiles
-- =====================================================================

-- Allow any logged-in user to see display names so they can search and share lists
CREATE POLICY "Profiles allow select for authenticated"
ON public.profiles FOR SELECT
TO authenticated
USING (true);

-- Allow profile creation for oneself (usually done by DB triggers, but safe to have)
CREATE POLICY "Profiles allow insert for authenticated owner"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

-- Allow updates to display names only for the profile owner
CREATE POLICY "Profiles allow update for owner"
ON public.profiles FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());


-- =====================================================================
-- 2. POLICIES FOR public.list_shares (Junction Table)
-- =====================================================================

-- Crucial: Allow authenticated users to SELECT shares without query recursion loops.
-- Since list_shares contains no sensitive fields (just UUID pairs), this is safe
-- and breaks the recursive loop with the shopping_lists SELECT policy.
CREATE POLICY "Shares select for authenticated"
ON public.list_shares FOR SELECT
TO authenticated
USING (true);

-- Only allow list owner to share a list (add entry in list_shares)
CREATE POLICY "Shares insert for owner"
ON public.list_shares FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.shopping_lists
    WHERE id = list_id AND owner_id = auth.uid()
  )
);

-- Allow list owner or the guest user themselves to delete access (unshare/leave list)
CREATE POLICY "Shares delete for owner or shared user"
ON public.list_shares FOR DELETE
TO authenticated
USING (
  user_id = auth.uid() OR
  EXISTS (
    SELECT 1 FROM public.shopping_lists
    WHERE id = list_id AND owner_id = auth.uid()
  )
);


-- =====================================================================
-- 3. POLICIES FOR public.shopping_lists
-- =====================================================================

-- Allow user to view lists they own, OR lists shared with them (via list_shares)
CREATE POLICY "Lists select for owner or guest"
ON public.shopping_lists FOR SELECT
TO authenticated
USING (
  owner_id = auth.uid() OR
  id IN (
    SELECT list_id FROM public.list_shares WHERE user_id = auth.uid()
  )
);

-- Allow logged-in users to create lists owned by themselves
CREATE POLICY "Lists insert for owner"
ON public.shopping_lists FOR INSERT
TO authenticated
WITH CHECK (owner_id = auth.uid());

-- Only allow list owners to update list metadata (like name)
CREATE POLICY "Lists update for owner"
ON public.shopping_lists FOR UPDATE
TO authenticated
USING (owner_id = auth.uid())
WITH CHECK (owner_id = auth.uid());

-- Only allow list owners to delete lists
CREATE POLICY "Lists delete for owner"
ON public.shopping_lists FOR DELETE
TO authenticated
USING (owner_id = auth.uid());


-- =====================================================================
-- 4. POLICIES FOR public.shopping_items
-- =====================================================================

-- Allow list participants (owners and guests) to view shopping items
CREATE POLICY "Items select for list participants"
ON public.shopping_items FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.shopping_lists
    WHERE id = list_id
  )
);

-- Allow list participants (owners and guests) to insert shopping items
CREATE POLICY "Items insert for list participants"
ON public.shopping_items FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.shopping_lists
    WHERE id = list_id
  )
);

-- Allow list participants (owners and guests) to toggle item completion status
CREATE POLICY "Items update for list participants"
ON public.shopping_items FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.shopping_lists
    WHERE id = list_id
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.shopping_lists
    WHERE id = list_id
  )
);

-- Allow list participants (owners and guests) to delete shopping items
CREATE POLICY "Items delete for list participants"
ON public.shopping_items FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.shopping_lists
    WHERE id = list_id
  )
);
