-- =============================================================================
-- GameHub Full Schema, Security, RPCs & Seed Data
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
  WITH CHECK (
    auth.uid() = user_id
    AND status = (SELECT p.status FROM public.profiles p WHERE p.user_id = auth.uid())
  );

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
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS game_ratings_update_own ON public.game_ratings;
CREATE POLICY game_ratings_update_own
  ON public.game_ratings FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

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
    AND (
      parent_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.game_comments p
        WHERE p.id = parent_id AND p.game_id = game_comments.game_id
      )
    )
  );

DROP POLICY IF EXISTS game_comments_update_own ON public.game_comments;
CREATE POLICY game_comments_update_own
  ON public.game_comments FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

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
  IF p_game_id IS NULL OR char_length(p_game_id) NOT BETWEEN 2 AND 64 OR p_game_id !~ '^[a-z0-9-]+$' THEN
    RAISE EXCEPTION 'Invalid game_id: %', p_game_id USING ERRCODE = '22023';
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
  IF p_game_id IS NULL OR char_length(p_game_id) NOT BETWEEN 2 AND 64 OR p_game_id !~ '^[a-z0-9-]+$' THEN
    RAISE EXCEPTION 'Invalid game_id: %', p_game_id USING ERRCODE = '22023';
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

-- -----------------------------------------------------------------------------
-- 6. Seed Data (dependency order, idempotent via ON CONFLICT DO NOTHING)
-- -----------------------------------------------------------------------------
INSERT INTO public.user_roles (user_id, role) VALUES
  ('13001eaa-464f-4447-a1ba-e92303c08bcd', 'admin'),
  ('caf60b1b-009a-4c99-9085-992ac105bdfc', 'user')
ON CONFLICT DO NOTHING;

INSERT INTO public.profiles (user_id, display_name, avatar_url, status, last_login_at, created_at, updated_at) VALUES
  ('13001eaa-464f-4447-a1ba-e92303c08bcd', 'admin', '', 'active', '2026-12-28 03:36:22.408115+00', '2026-12-28 01:54:42.434444+00', '2026-12-28 03:36:22.408115+00'),
  ('caf60b1b-009a-4c99-9085-992ac105bdfc', 'hoang', '', 'active', null, '2026-12-28 01:54:42.434444+00', '2026-12-28 01:54:42.434444+00')
ON CONFLICT DO NOTHING;

INSERT INTO public.game_stats (game_id, play_count, updated_at) VALUES
  ('arrow-escape', 2, '2026-12-23 01:55:26.820699+00'),
  ('classic-animal-matching-game', 2, '2026-12-28 03:09:34.197438+00'),
  ('evoclash', 20, '2026-12-24 03:16:32.049849+00'),
  ('fruit-ninja', 1, '2026-12-28 02:26:16.652878+00'),
  ('knife-hit', 32, '2026-12-28 01:55:50.21264+00'),
  ('parking-jam', 18, '2026-12-28 03:10:13.988679+00'),
  ('suika-merge', 4, '2026-12-28 02:26:24.324783+00'),
  ('vua-tu-vung', 3, '2026-12-24 01:52:18.085998+00')
ON CONFLICT DO NOTHING;

INSERT INTO public.game_saves (id, user_id, game_id, data, updated_at) VALUES
  ('149f7b48-dea0-40e1-ae5a-0e4d24f043ad', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 'suika-merge', '{"keys": {"suika_best_score": "4068"}, "updatedAt": 1798104445062, "progressScore": 4068}', '2026-12-24 09:27:25.062+00'),
  ('31dca2df-e462-4e82-a818-131b8fdc0fea', '13001eaa-464f-4447-a1ba-e92303c08bcd', 'parking-jam', '{"keys": {"parking_jam_hub_save_v1": "{\"coins\":390,\"unlockedLevel\":15,\"levelStars\":{\"1\":3,\"2\":3,\"3\":2,\"4\":3,\"5\":2,\"6\":2,\"7\":2,\"8\":3,\"9\":3,\"10\":2,\"11\":3,\"12\":2,\"13\":2,\"14\":2},\"darkMode\":false,\"soundOn\":true}"}, "updatedAt": 1798427437443, "progressScore": 15014}', '2026-12-28 03:10:37.597656+00'),
  ('3a557c48-3f75-4c2d-9074-5f3663844264', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 'tower-defense', '{"keys": {"td_hub_save": "{\"hubGold\":38,\"unlockedStage\":4,\"stars\":{\"1\":2,\"2\":3,\"3\":3},\"bestWave\":5,\"maxPathLen\":17,\"questClaimed\":false,\"shopLevels\":{\"gun\":1}}"}, "updatedAt": 1797906981460, "progressScore": 4338}', '2026-12-22 02:36:21.46+00'),
  ('47791e1b-ae56-4146-88b7-d1b108f4677b', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 'candy-kingdom', '{"keys": {"ccs_authentic_save_v1": "{\"unlockedLevel\":4,\"stars\":{\"1\":3,\"2\":3,\"3\":3},\"lives\":5,\"lastLifeLostAt\":null,\"gold\":5,\"boosters\":{\"hammer\":0,\"switch\":0,\"shuffle\":0},\"sound\":true}"}, "updatedAt": 1797906956806, "progressScore": 4003}', '2026-12-22 02:35:56.806+00'),
  ('57215e90-8285-4fb9-a4ab-dd79c61b026b', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 'vua-tu-vung', '{"keys": {"vtv_fill_best": "170", "vtv_chain_best": "18"}, "updatedAt": 1798077153497, "progressScore": 188}', '2026-12-24 01:52:33.497+00'),
  ('58df7d5f-f31d-4506-8b08-94e35e6fa7e8', '13001eaa-464f-4447-a1ba-e92303c08bcd', 'suika-merge', '{"keys": {"suika_best_score": "4068"}, "updatedAt": 1798424784025, "progressScore": 4068}', '2026-12-28 02:26:24.025+00'),
  ('7adf2884-4765-4f45-b3ac-559c4fe7bdfd', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 'parking-jam', '{"keys": {"parking_jam_hub_save_v1": "{\"coins\":380,\"unlockedLevel\":14,\"levelStars\":{\"1\":3,\"2\":3,\"3\":2,\"4\":3,\"5\":2,\"6\":2,\"7\":2,\"8\":3,\"9\":3,\"10\":2,\"11\":3,\"12\":2,\"13\":2},\"darkMode\":false,\"soundOn\":true}"}, "updatedAt": 1798166084743, "progressScore": 14013}', '2026-12-25 02:34:44.743+00'),
  ('7e8e6a82-ffc1-4af4-b462-7c511d7993fe', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 'knife-hit', '{"keys": {"kh_apples": "22", "kh_equipped": "\"amkhi_shuriken6\"", "kh_unlocked": "[\"steel_classic\",\"crimson_kunai\",\"jade_dagger\",\"bamboo_kunai\",\"flame_blade\",\"sand_dagger\",\"frost_spear\",\"amkhi_shuriken6\"]", "kh_max_stage": "7", "kh_best_score": "78"}, "updatedAt": 1798104144217, "progressScore": 7078}', '2026-12-24 09:22:24.217+00'),
  ('87a32948-41e0-4402-955c-7c695d2ec9a4', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 'arrow-escape', '{"keys": {"arrow_game_progress_v1": "{\"coins\":330,\"unlockedLevel\":2,\"unlockedStage\":4,\"starsMap\":{\"1-1\":2,\"1-2\":3,\"1-3\":2,\"1-4\":1,\"1-5\":1,\"1-6\":1,\"1-7\":1,\"1-8\":3,\"1-9\":1,\"1-10\":3,\"1-11\":3,\"1-12\":2,\"1-13\":3,\"1-14\":3,\"1-15\":1,\"1-16\":3,\"1-17\":2,\"1-18\":2,\"1-19\":2,\"1-20\":2,\"2-1\":3,\"2-2\":3,\"2-3\":2},\"recordsMap\":{\"1-2\":{\"bestTime\":43,\"fewestMistakes\":0},\"1-3\":{\"bestTime\":36,\"fewestMistakes\":1},\"1-4\":{\"bestTime\":44,\"fewestMistakes\":2},\"1-5\":{\"bestTime\":43,\"fewestMistakes\":2},\"1-6\":{\"bestTime\":76,\"fewestMistakes\":2},\"1-7\":{\"bestTime\":58,\"fewestMistakes\":2},\"1-8\":{\"bestTime\":79,\"fewestMistakes\":0},\"1-9\":{\"bestTime\":127,\"fewestMistakes\":2},\"1-10\":{\"bestTime\":16,\"fewestMistakes\":0},\"1-11\":{\"bestTime\":17,\"fewestMistakes\":0},\"1-12\":{\"bestTime\":40,\"fewestMistakes\":1},\"1-13\":{\"bestTime\":19,\"fewestMistakes\":0},\"1-14\":{\"bestTime\":17,\"fewestMistakes\":0},\"1-15\":{\"bestTime\":28,\"fewestMistakes\":2},\"1-16\":{\"bestTime\":18,\"fewestMistakes\":0},\"1-17\":{\"bestTime\":23,\"fewestMistakes\":1},\"1-18\":{\"bestTime\":26,\"fewestMistakes\":1},\"1-19\":{\"bestTime\":14,\"fewestMistakes\":1},\"1-20\":{\"bestTime\":19,\"fewestMistakes\":1},\"2-1\":{\"bestTime\":26,\"fewestMistakes\":0},\"2-2\":{\"bestTime\":10,\"fewestMistakes\":0},\"2-3\":{\"bestTime\":24,\"fewestMistakes\":1}}}", "arrow_game_settings_v1": "{\"theme\":\"dark\",\"soundEnabled\":true}"}, "updatedAt": 1797990926142, "progressScore": 204}', '2026-12-23 01:55:26.142+00'),
  ('912cc054-e107-49b6-b3f4-9a83bdd7fc93', '13001eaa-464f-4447-a1ba-e92303c08bcd', 'water-sort', '{"keys": {"water_sort_hub_save_v1": "{\"coins\":260,\"unlockedLevel\":7,\"levelStars\":{\"1\":3,\"2\":3,\"3\":3,\"4\":3,\"5\":3,\"6\":3},\"darkMode\":false,\"soundOn\":true}"}, "updatedAt": 1797471748115, "progressScore": 7006}', '2026-12-17 01:42:28.115+00'),
  ('93cd5602-24ff-4cb9-8731-cfe97c2b0ece', '13001eaa-464f-4447-a1ba-e92303c08bcd', 'arrow-escape', '{"keys": {"arrow_game_progress_v1": "{\"coins\":190,\"unlockedLevel\":1,\"unlockedStage\":10,\"starsMap\":{\"1-1\":2,\"1-2\":3,\"1-3\":2,\"1-4\":1,\"1-5\":1,\"1-6\":1,\"1-7\":1,\"1-8\":3,\"1-9\":1},\"recordsMap\":{\"1-2\":{\"bestTime\":43,\"fewestMistakes\":0},\"1-3\":{\"bestTime\":36,\"fewestMistakes\":1},\"1-4\":{\"bestTime\":44,\"fewestMistakes\":2},\"1-5\":{\"bestTime\":43,\"fewestMistakes\":2},\"1-6\":{\"bestTime\":76,\"fewestMistakes\":2},\"1-7\":{\"bestTime\":58,\"fewestMistakes\":2},\"1-8\":{\"bestTime\":79,\"fewestMistakes\":0},\"1-9\":{\"bestTime\":127,\"fewestMistakes\":2}}}", "arrow_game_settings_v1": "{\"theme\":\"dark\",\"soundEnabled\":true}"}, "updatedAt": 1797473603897, "progressScore": 110}', '2026-12-17 02:13:23.898+00'),
  ('9a255d0a-eddf-4591-ab97-b44a0ba8c1e8', '13001eaa-464f-4447-a1ba-e92303c08bcd', 'fruit-ninja', '{"keys": {"fruit_ninja_hub_save_v1": "{\"coins\":230,\"bestClassic\":457,\"bestArcade\":0,\"unlockedStage\":1,\"stageStars\":{},\"unlockedBlades\":[\"steel\"],\"equippedBlade\":\"steel\",\"equipShield\":false,\"equipMagnet\":false,\"lightDojo\":false,\"soundOn\":true}"}, "updatedAt": 1798424776377, "progressScore": 1687}', '2026-12-28 02:26:16.514318+00'),
  ('aced53a8-d0de-49df-9bd3-1f6e21d27455', '13001eaa-464f-4447-a1ba-e92303c08bcd', 'classic-animal', '{"keys": {"pikachu_1000_save_v1": "{\"coins\":360,\"maxUnlocked\":6,\"stars\":{\"1\":3,\"2\":2,\"3\":3,\"4\":2,\"5\":2},\"claimedChests\":{},\"themePack\":2,\"sound\":true,\"darkMode\":false}"}, "updatedAt": 1798427403640, "progressScore": 1005}', '2026-12-28 03:10:03.812337+00'),
  ('bcb32a4d-8e57-4ae3-adcf-2203906e1028', '13001eaa-464f-4447-a1ba-e92303c08bcd', 'knife-hit', '{"keys": {"kh_apples": "8", "kh_equipped": "\"amkhi_shuriken6\"", "kh_unlocked": "[\"steel_classic\",\"crimson_kunai\",\"jade_dagger\",\"bamboo_kunai\",\"flame_blade\",\"sand_dagger\",\"frost_spear\",\"amkhi_shuriken6\"]", "kh_max_stage": "7", "kh_best_score": "80"}, "updatedAt": 1798422949611, "progressScore": 7080}', '2026-12-28 01:55:49.982995+00'),
  ('c003181a-d661-44a3-ba19-e4b32c64ec10', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 'fruit-ninja', '{"keys": {"fruit_ninja_hub_save_v1": "{\"coins\":230,\"bestClassic\":457,\"bestArcade\":0,\"unlockedStage\":1,\"stageStars\":{},\"unlockedBlades\":[\"steel\"],\"equippedBlade\":\"steel\",\"equipShield\":false,\"equipMagnet\":false,\"lightDojo\":false,\"soundOn\":true}"}, "updatedAt": 1797907284517, "progressScore": 1687}', '2026-12-22 02:41:24.517+00'),
  ('c74b8522-da81-4881-962f-e73ba9d6f15a', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 'blockudoku', '{"keys": {"blockudoku_hub_save_v1": "{\"coins\":250,\"bestScore\":819,\"unlockedLevel\":1,\"levelStars\":{},\"darkMode\":false,\"soundOn\":true}"}, "updatedAt": 1797906971330, "progressScore": 1819}', '2026-12-22 02:36:11.33+00'),
  ('de05050e-866b-410d-97f9-f8dbd8a63021', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 'water-sort', '{"keys": {"water_sort_hub_save_v1": "{\"coins\":260,\"unlockedLevel\":7,\"levelStars\":{\"1\":3,\"2\":3,\"3\":3,\"4\":3,\"5\":3,\"6\":3},\"darkMode\":false,\"soundOn\":true}"}, "updatedAt": 1797906931365, "progressScore": 7006}', '2026-12-22 02:35:31.365+00'),
  ('debdc4cc-b8a3-44ee-8090-ced3b8a0039b', '13001eaa-464f-4447-a1ba-e92303c08bcd', 'blockudoku', '{"keys": {"blockudoku_hub_save_v1": "{\"coins\":250,\"bestScore\":819,\"unlockedLevel\":1,\"levelStars\":{},\"darkMode\":false,\"soundOn\":true}"}, "updatedAt": 1797393912355, "progressScore": 1819}', '2026-12-16 04:05:12.355+00'),
  ('e5f58d01-eea8-4e9f-bd27-0c18a92790ea', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 'evoclash', '{"keys": {"evoclash_vn_save_v1": "{\"coins\":0,\"lastDailyDate\":\"\",\"maxUnlockedLevel\":2,\"playerName\":\"Chiến Binh\",\"serverLeaderboard\":[{\"name\":\"Hỏa Long Đế\",\"score\":18450,\"date\":\"Hôm nay\"},{\"name\":\"Sát Thần 99\",\"score\":14200,\"date\":\"Hôm nay\"},{\"name\":\"Vua Tiến Hóa\",\"score\":9850,\"date\":\"Hôm qua\"},{\"name\":\"Kiếm Ma VN\",\"score\":6400,\"date\":\"2 ngày trước\"},{\"name\":\"Bóng Đêm 36\",\"score\":3120,\"date\":\"3 ngày trước\"}]}"}, "updatedAt": 1798081933487, "progressScore": 2000}', '2026-12-24 03:12:13.487+00'),
  ('e610bb3c-2fac-4b7b-8637-456a3c137a54', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 'classic-animal', '{"keys": {"pikachu_1000_save_v1": "{\"coins\":355,\"maxUnlocked\":6,\"stars\":{\"1\":3,\"2\":2,\"3\":3,\"4\":2,\"5\":2},\"claimedChests\":{},\"themePack\":2,\"sound\":true,\"darkMode\":false}"}, "updatedAt": 1797906961574, "progressScore": 1005}', '2026-12-22 02:36:01.574+00'),
  ('fe7763d4-07de-484a-aa0f-643e8d25fdbf', '13001eaa-464f-4447-a1ba-e92303c08bcd', 'candy-kingdom', '{"keys": {"ccs_authentic_save_v1": "{\"unlockedLevel\":4,\"stars\":{\"1\":3,\"2\":3,\"3\":3},\"lives\":5,\"lastLifeLostAt\":null,\"gold\":5,\"boosters\":{\"hammer\":2,\"switch\":1,\"shuffle\":0},\"sound\":true}"}, "updatedAt": 1797389001333, "progressScore": 4003}', '2026-12-16 02:43:21.333+00')
ON CONFLICT DO NOTHING;

INSERT INTO public.game_ratings (id, game_id, user_id, rating, comment, created_at, updated_at) VALUES
  ('34804297-6cbd-41e9-a293-3a1372e1f2fe', 'knife-hit', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 5, '', '2026-12-23 10:24:36.39854+00', '2026-12-23 10:24:36.26+00'),
  ('49a4dc98-f539-43e9-a547-a36b79db7b3f', 'knife-hit', '13001eaa-464f-4447-a1ba-e92303c08bcd', 5, '', '2026-12-28 01:50:25.786061+00', '2026-12-28 01:50:25.604+00'),
  ('52518568-1a4f-498c-8323-82142a9dd3d3', 'suika-merge', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 5, '', '2026-12-24 09:25:44.102666+00', '2026-12-24 09:25:43.913+00'),
  ('8369fad1-a4a5-4d09-b802-bf748ad09c47', 'vua-tu-vung', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 5, '', '2026-12-24 01:52:34.859329+00', '2026-12-24 01:52:34.659+00'),
  ('9aa17647-b2d2-40aa-acca-faa4b690345d', 'parking-jam', '13001eaa-464f-4447-a1ba-e92303c08bcd', 5, 'Game hay xứng đáng giải trí', '2026-12-28 03:10:54.36019+00', '2026-12-28 03:10:54.111+00'),
  ('f1039c03-668b-427e-afa2-7e280cf77b7e', 'evoclash', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 5, '', '2026-12-24 02:18:06.229347+00', '2026-12-24 02:18:06.11+00'),
  ('f147c6db-ed93-4473-bb27-2d7f6943ac84', 'arrow-escape', 'caf60b1b-009a-4c99-9085-992ac105bdfc', 5, '', '2026-12-23 01:24:42.270137+00', '2026-12-23 01:24:42.079+00')
ON CONFLICT DO NOTHING;

-- Insert top-level comments before replies so parent_id FK is satisfied
INSERT INTO public.game_comments (id, game_id, user_id, parent_id, content, created_at, updated_at) VALUES
  ('832c471f-190a-464a-bfa4-05286f30540a', 'fruit-ninja', '13001eaa-464f-4447-a1ba-e92303c08bcd', null, 'Gaem hơi chậm nên fix đi', '2026-12-28 03:12:47.668045+00', '2026-12-28 03:12:47.668045+00'),
  ('83b96244-d8bd-4aa0-a1d5-452a57fe8673', 'knife-hit', '13001eaa-464f-4447-a1ba-e92303c08bcd', null, 'test', '2026-12-28 02:43:37.594303+00', '2026-12-28 02:43:37.594303+00')
ON CONFLICT DO NOTHING;

INSERT INTO public.game_comments (id, game_id, user_id, parent_id, content, created_at, updated_at) VALUES
  ('3e425cd0-477b-45e9-85bd-774c7ad6c350', 'fruit-ninja', '13001eaa-464f-4447-a1ba-e92303c08bcd', '832c471f-190a-464a-bfa4-05286f30540a', 'Kkkk', '2026-12-28 03:12:57.420943+00', '2026-12-28 03:12:57.420943+00'),
  ('b7c3cd22-d359-4b44-b422-5032626a909c', 'knife-hit', '13001eaa-464f-4447-a1ba-e92303c08bcd', '83b96244-d8bd-4aa0-a1d5-452a57fe8673', 'test trả lời bình luận', '2026-12-28 02:45:49.870445+00', '2026-12-28 02:45:49.870445+00')
ON CONFLICT DO NOTHING;

INSERT INTO public.game_comment_likes (comment_id, user_id, created_at) VALUES
  ('83b96244-d8bd-4aa0-a1d5-452a57fe8673', '13001eaa-464f-4447-a1ba-e92303c08bcd', '2026-12-28 02:43:52.811705+00')
ON CONFLICT DO NOTHING;

COMMIT;
