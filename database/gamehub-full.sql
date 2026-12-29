-- =============================================================================
-- GameHub Full Schema, Security & RPCs
-- =============================================================================
-- Usage:
--   Run in Supabase SQL Editor (or psql against a Supabase database) inside
--   a single transaction. Safe to re-run (idempotent DDL + ON CONFLICT DO NOTHING).
--
-- IMPORTANT — auth.users Foreign Key Note:
--   Tables (profiles, user_roles, game_saves, game_ratings, game_comments,
--   game_comment_likes) reference auth.users(id) ON DELETE CASCADE.
--   1. When importing into Supabase, ensure the matching users exist in
--      auth.users first (e.g., user IDs 13001eaa-464f-4447-a1ba-e92303c08bcd
--      and caf60b1b-009a-4c99-9085-992ac105bdfc).
--   2. If importing into a blank local PostgreSQL without Supabase auth.users,
--      create a stub auth.users table first or temporarily drop/defer the
--      *_user_id_fkey constraints before running the INSERT section.
-- =============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Tables (dependency order)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '' CHECK (char_length(display_name) <= 40),
  avatar_url text NOT NULL DEFAULT '' CHECK (char_length(avatar_url) <= 500),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin'))
);

CREATE TABLE IF NOT EXISTS public.game_stats (
  game_id text PRIMARY KEY CHECK (char_length(game_id) BETWEEN 2 AND 64 AND game_id ~ '^[a-z0-9-]+$'),
  play_count bigint NOT NULL DEFAULT 0 CHECK (play_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.game_saves (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_id text NOT NULL CHECK (char_length(game_id) BETWEEN 2 AND 64 AND game_id ~ '^[a-z0-9-]+$'),
  data jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(data) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT game_saves_user_game_unique UNIQUE (user_id, game_id)
);

CREATE TABLE IF NOT EXISTS public.game_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id text NOT NULL CHECK (char_length(game_id) BETWEEN 2 AND 64 AND game_id ~ '^[a-z0-9-]+$'),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL DEFAULT '' CHECK (char_length(comment) <= 300),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT game_ratings_user_game_unique UNIQUE (user_id, game_id)
);

CREATE TABLE IF NOT EXISTS public.game_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id text NOT NULL CHECK (char_length(game_id) BETWEEN 2 AND 64 AND game_id ~ '^[a-z0-9-]+$'),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.game_comments(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(btrim(content)) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.game_comment_likes (
  comment_id uuid NOT NULL REFERENCES public.game_comments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (comment_id, user_id)
);

-- -----------------------------------------------------------------------------
-- 2. Indexes
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_game_saves_user_updated
  ON public.game_saves (user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_game_ratings_game_updated
  ON public.game_ratings (game_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_game_comments_game_created
  ON public.game_comments (game_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_game_comments_parent_id
  ON public.game_comments (parent_id);

-- -----------------------------------------------------------------------------
-- 3. Trigger Functions & Triggers
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_game_saves_updated_at ON public.game_saves;
CREATE TRIGGER trg_game_saves_updated_at
  BEFORE UPDATE ON public.game_saves
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_game_ratings_updated_at ON public.game_ratings;
CREATE TRIGGER trg_game_ratings_updated_at
  BEFORE UPDATE ON public.game_ratings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_game_stats_updated_at ON public.game_stats;
CREATE TRIGGER trg_game_stats_updated_at
  BEFORE UPDATE ON public.game_stats
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_game_comments_updated_at ON public.game_comments;
CREATE TRIGGER trg_game_comments_updated_at
  BEFORE UPDATE ON public.game_comments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.validate_game_comment_parent()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.parent_id IS NOT NULL THEN
    IF NEW.parent_id = NEW.id THEN
      RAISE EXCEPTION 'Comment cannot reply to itself' USING ERRCODE = '22023';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.game_comments p
      WHERE p.id = NEW.parent_id AND p.game_id = NEW.game_id
    ) THEN
      RAISE EXCEPTION 'Parent comment not found in game %', NEW.game_id USING ERRCODE = '23503';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_game_comments_validate_parent ON public.game_comments;
CREATE TRIGGER trg_game_comments_validate_parent
  BEFORE INSERT OR UPDATE OF parent_id, game_id ON public.game_comments
  FOR EACH ROW EXECUTE FUNCTION public.validate_game_comment_parent();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name, avatar_url)
  VALUES (
    NEW.id,
    LEFT(COALESCE(NULLIF(BTRIM(NEW.raw_user_meta_data->>'display_name'), ''), NULLIF(SPLIT_PART(NEW.email, '@', 1), ''), 'Player'), 40),
    LEFT(COALESCE(NEW.raw_user_meta_data->>'avatar_url', ''), 500)
  )
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 4. Row Level Security (RLS) & Table Grants
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_saves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_comment_likes ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT ON public.game_stats TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_saves TO authenticated;
GRANT SELECT ON public.game_ratings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.game_ratings TO authenticated;
GRANT SELECT ON public.game_comments TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.game_comments TO authenticated;
GRANT SELECT ON public.game_comment_likes TO anon, authenticated;
GRANT INSERT, DELETE ON public.game_comment_likes TO authenticated;

-- profiles
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS profiles_select_admin ON public.profiles;
CREATE POLICY profiles_select_admin
  ON public.profiles FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (display_name, avatar_url) ON public.profiles TO authenticated;

-- user_roles
DROP POLICY IF EXISTS user_roles_select_own ON public.user_roles;
CREATE POLICY user_roles_select_own
  ON public.user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- game_stats
DROP POLICY IF EXISTS game_stats_select_public ON public.game_stats;
CREATE POLICY game_stats_select_public
  ON public.game_stats FOR SELECT TO anon, authenticated
  USING (true);

-- game_saves
DROP POLICY IF EXISTS game_saves_select_own ON public.game_saves;
CREATE POLICY game_saves_select_own
  ON public.game_saves FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS game_saves_insert_own ON public.game_saves;
CREATE POLICY game_saves_insert_own
  ON public.game_saves FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS game_saves_update_own ON public.game_saves;
CREATE POLICY game_saves_update_own
  ON public.game_saves FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS game_saves_delete_own ON public.game_saves;
CREATE POLICY game_saves_delete_own
  ON public.game_saves FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- game_ratings
DROP POLICY IF EXISTS game_ratings_select_public ON public.game_ratings;
CREATE POLICY game_ratings_select_public
  ON public.game_ratings FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS game_ratings_insert_own ON public.game_ratings;
CREATE POLICY game_ratings_insert_own
  ON public.game_ratings FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = auth.uid() AND p.status = 'active')
  );

DROP POLICY IF EXISTS game_ratings_update_own ON public.game_ratings;
CREATE POLICY game_ratings_update_own
  ON public.game_ratings FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = auth.uid() AND p.status = 'active')
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = auth.uid() AND p.status = 'active')
  );

DROP POLICY IF EXISTS game_ratings_delete_own ON public.game_ratings;
CREATE POLICY game_ratings_delete_own
  ON public.game_ratings FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- game_comments
DROP POLICY IF EXISTS game_comments_select_public ON public.game_comments;
CREATE POLICY game_comments_select_public
  ON public.game_comments FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS game_comments_insert_own ON public.game_comments;
CREATE POLICY game_comments_insert_own
  ON public.game_comments FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = auth.uid() AND p.status = 'active')
  );

DROP POLICY IF EXISTS game_comments_update_own ON public.game_comments;
CREATE POLICY game_comments_update_own
  ON public.game_comments FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = auth.uid() AND p.status = 'active')
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = auth.uid() AND p.status = 'active')
  );

DROP POLICY IF EXISTS game_comments_delete_own ON public.game_comments;
CREATE POLICY game_comments_delete_own
  ON public.game_comments FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- game_comment_likes
DROP POLICY IF EXISTS game_comment_likes_select_public ON public.game_comment_likes;
CREATE POLICY game_comment_likes_select_public
  ON public.game_comment_likes FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS game_comment_likes_insert_own ON public.game_comment_likes;
CREATE POLICY game_comment_likes_insert_own
  ON public.game_comment_likes FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS game_comment_likes_delete_own ON public.game_comment_likes;
CREATE POLICY game_comment_likes_delete_own
  ON public.game_comment_likes FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 5. RPC Functions & Grants
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.increment_game_play(p_game_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_game_id IS NULL OR p_game_id NOT IN (
    'fruit-ninja', 'arrow-escape', 'candy-kingdom', 'classic-animal-matching',
    'blockudoku', 'parking-jam', 'water-sort', 'tower-defense',
    'vua-tu-vung', 'knife-hit', 'suika-merge', 'evoclash', 'mini-auto-chess', 'deep-miner', 'quiz-arena'
  ) THEN
    RAISE EXCEPTION 'Unknown game_id: %', p_game_id USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.game_stats (game_id, play_count, updated_at)
  VALUES (p_game_id, 1, now())
  ON CONFLICT (game_id) DO UPDATE
    SET play_count = public.game_stats.play_count + 1,
        updated_at = now();
END;
$$;

CREATE OR REPLACE FUNCTION public.get_game_hub_stats()
RETURNS TABLE (
  game_id text,
  play_count bigint,
  avg_rating numeric,
  rating_count bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH ratings_agg AS (
    SELECT
      gr.game_id,
      ROUND(AVG(gr.rating)::numeric, 2) AS avg_rating,
      COUNT(*)::bigint AS rating_count
    FROM public.game_ratings gr
    GROUP BY gr.game_id
  )
  SELECT
    COALESCE(gs.game_id, ra.game_id) AS game_id,
    COALESCE(gs.play_count, 0)::bigint AS play_count,
    COALESCE(ra.avg_rating, 0)::numeric AS avg_rating,
    COALESCE(ra.rating_count, 0)::bigint AS rating_count
  FROM public.game_stats gs
  FULL OUTER JOIN ratings_agg ra ON ra.game_id = gs.game_id;
$$;

CREATE OR REPLACE FUNCTION public.touch_last_login()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.profiles
  SET last_login_at = now()
  WHERE user_id = auth.uid();
END;
$$;

CREATE OR REPLACE FUNCTION public.get_recent_top_ratings(p_limit int DEFAULT 20)
RETURNS TABLE (
  id uuid,
  game_id text,
  rating int,
  comment text,
  updated_at timestamptz,
  display_name text,
  avatar_url text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    gr.id,
    gr.game_id,
    gr.rating::int,
    COALESCE(gr.comment, '') AS comment,
    gr.updated_at,
    COALESCE(NULLIF(p.display_name, ''), 'Người chơi') AS display_name,
    COALESCE(p.avatar_url, '') AS avatar_url
  FROM public.game_ratings gr
  LEFT JOIN public.profiles p ON p.user_id = gr.user_id
  WHERE gr.rating >= 4
  ORDER BY gr.updated_at DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 20), 1), 50);
$$;

CREATE OR REPLACE FUNCTION public.get_game_comments(p_game_id text)
RETURNS TABLE (
  id uuid,
  game_id text,
  user_id uuid,
  parent_id uuid,
  content text,
  created_at timestamptz,
  updated_at timestamptz,
  display_name text,
  avatar_url text,
  like_count bigint,
  liked_by_me boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_game_id IS NULL OR p_game_id NOT IN (
    'fruit-ninja', 'arrow-escape', 'candy-kingdom', 'classic-animal-matching',
    'blockudoku', 'parking-jam', 'water-sort', 'tower-defense',
    'vua-tu-vung', 'knife-hit', 'suika-merge', 'evoclash', 'mini-auto-chess', 'deep-miner', 'quiz-arena'
  ) THEN
    RAISE EXCEPTION 'Unknown game_id: %', p_game_id USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  SELECT
    c.id,
    c.game_id,
    c.user_id,
    c.parent_id,
    c.content,
    c.created_at,
    c.updated_at,
    COALESCE(NULLIF(p.display_name, ''), 'Người chơi') AS display_name,
    COALESCE(p.avatar_url, '') AS avatar_url,
    COALESCE(l.like_count, 0)::bigint AS like_count,
    COALESCE(l.liked_by_me, false) AS liked_by_me
  FROM public.game_comments c
  LEFT JOIN public.profiles p ON p.user_id = c.user_id
  LEFT JOIN (
    SELECT
      gcl.comment_id,
      COUNT(*)::bigint AS like_count,
      BOOL_OR(gcl.user_id = auth.uid()) AS liked_by_me
    FROM public.game_comment_likes gcl
    GROUP BY gcl.comment_id
  ) l ON l.comment_id = c.id
  WHERE c.game_id = p_game_id
  ORDER BY c.created_at ASC;
END;
$$;

CREATE OR REPLACE FUNCTION public.toggle_comment_like(p_comment_id uuid)
RETURNS TABLE (
  liked boolean,
  like_count bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_liked boolean;
  v_count bigint;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;

  DELETE FROM public.game_comment_likes
  WHERE comment_id = p_comment_id AND user_id = v_uid;

  IF FOUND THEN
    v_liked := false;
  ELSE
    INSERT INTO public.game_comment_likes (comment_id, user_id)
    VALUES (p_comment_id, v_uid)
    ON CONFLICT (comment_id, user_id) DO NOTHING;
    v_liked := true;
  END IF;

  SELECT COUNT(*)::bigint INTO v_count
  FROM public.game_comment_likes
  WHERE comment_id = p_comment_id;

  RETURN QUERY SELECT v_liked, v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_game_play(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_game_play(text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_game_hub_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_game_hub_stats() TO anon, authenticated;

REVOKE ALL ON FUNCTION public.touch_last_login() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.touch_last_login() TO authenticated;

REVOKE ALL ON FUNCTION public.get_recent_top_ratings(int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_recent_top_ratings(int) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_game_comments(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_game_comments(text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.toggle_comment_like(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.toggle_comment_like(uuid) TO authenticated;

COMMIT;
