ALTER TABLE public.groups ADD COLUMN language_code text NOT NULL DEFAULT 'es';

CREATE TABLE public.user_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  language_code text NOT NULL DEFAULT 'es',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.user_preferences TO authenticated;
GRANT ALL ON public.user_preferences TO service_role;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY user_preferences_read ON public.user_preferences FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY user_preferences_insert ON public.user_preferences FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY user_preferences_update ON public.user_preferences FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL DEFAULT '',
  media_path text,
  media_kind text NOT NULL DEFAULT 'text' CHECK (media_kind IN ('text', 'image', 'video', 'audio', 'document')),
  language_code text NOT NULL DEFAULT 'es',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.posts TO authenticated;
GRANT ALL ON public.posts TO service_role;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY posts_public_read ON public.posts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY posts_owner_insert ON public.posts FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY posts_owner_update ON public.posts FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY posts_owner_delete ON public.posts FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX posts_user_created_idx ON public.posts (user_id, created_at DESC);

CREATE TABLE public.post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (length(trim(body)) > 0),
  language_code text NOT NULL DEFAULT 'es',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.post_comments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.post_comments TO authenticated;
GRANT ALL ON public.post_comments TO service_role;
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY post_comments_public_read ON public.post_comments FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY post_comments_owner_insert ON public.post_comments FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY post_comments_owner_update ON public.post_comments FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY post_comments_owner_delete ON public.post_comments FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX post_comments_post_created_idx ON public.post_comments (post_id, created_at DESC);
CREATE INDEX post_comments_user_created_idx ON public.post_comments (user_id, created_at DESC);

CREATE TABLE public.post_reactions (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  emoji text NOT NULL CHECK (emoji IN ('😆', '😍', '😭', '👍')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);
GRANT SELECT ON public.post_reactions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.post_reactions TO authenticated;
GRANT ALL ON public.post_reactions TO service_role;
ALTER TABLE public.post_reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY post_reactions_public_read ON public.post_reactions FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY post_reactions_owner_insert ON public.post_reactions FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY post_reactions_owner_update ON public.post_reactions FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY post_reactions_owner_delete ON public.post_reactions FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX post_reactions_user_post_idx ON public.post_reactions (user_id, post_id);

CREATE TABLE public.stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  caption text NOT NULL DEFAULT '',
  media_path text NOT NULL,
  media_kind text NOT NULL CHECK (media_kind IN ('image', 'video')),
  language_code text NOT NULL DEFAULT 'es',
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz
);
GRANT SELECT ON public.stories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.stories TO authenticated;
GRANT ALL ON public.stories TO service_role;
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
CREATE POLICY stories_public_read ON public.stories FOR SELECT TO anon USING (expires_at IS NULL OR expires_at > now());
CREATE POLICY stories_member_read ON public.stories FOR SELECT TO authenticated USING ((expires_at IS NULL OR expires_at > now()) OR user_id = (select auth.uid()));
CREATE POLICY stories_owner_insert ON public.stories FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY stories_owner_update ON public.stories FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY stories_owner_delete ON public.stories FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX stories_user_created_idx ON public.stories (user_id, created_at DESC);
CREATE INDEX stories_expires_idx ON public.stories (expires_at) WHERE expires_at IS NOT NULL;

CREATE TABLE public.saved_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE,
  video_id uuid REFERENCES public.videos(id) ON DELETE CASCADE,
  story_id uuid REFERENCES public.stories(id) ON DELETE CASCADE,
  saved_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT saved_content_one_target CHECK (num_nonnulls(post_id, video_id, story_id) = 1),
  CONSTRAINT saved_content_post_unique UNIQUE (user_id, post_id),
  CONSTRAINT saved_content_video_unique UNIQUE (user_id, video_id),
  CONSTRAINT saved_content_story_unique UNIQUE (user_id, story_id)
);
GRANT SELECT, INSERT, DELETE ON public.saved_content TO authenticated;
GRANT ALL ON public.saved_content TO service_role;
ALTER TABLE public.saved_content ENABLE ROW LEVEL SECURITY;
CREATE POLICY saved_content_owner_read ON public.saved_content FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY saved_content_owner_insert ON public.saved_content FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY saved_content_owner_delete ON public.saved_content FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX saved_content_user_saved_idx ON public.saved_content (user_id, saved_at DESC);
CREATE INDEX saved_content_post_idx ON public.saved_content (post_id) WHERE post_id IS NOT NULL;
CREATE INDEX saved_content_video_idx ON public.saved_content (video_id) WHERE video_id IS NOT NULL;
CREATE INDEX saved_content_story_idx ON public.saved_content (story_id) WHERE story_id IS NOT NULL;