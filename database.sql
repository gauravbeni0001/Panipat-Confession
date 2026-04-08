-- ==========================================
-- PANIPAT CONFESSIONS DATABASE SCHEMA
-- ==========================================

-- 1. POSTS TABLE
-- Stores all anonymous confessions
CREATE TABLE IF NOT EXISTS public.posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    place_id TEXT NOT NULL,
    place_name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'general',
    content_text TEXT,
    image_url TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    expires_at TIMESTAMPTZ DEFAULT (now() + interval '24 hours'),
    is_hidden BOOLEAN DEFAULT false,
    likes_count INT DEFAULT 0,
    funny_count INT DEFAULT 0,
    shocked_count INT DEFAULT 0
);

-- 2. REACTIONS TABLE
-- Stores likes/reactions to prevent duplicates using session_id
CREATE TABLE IF NOT EXISTS public.reactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
    type TEXT NOT NULL, -- 'like', 'funny', 'shocked'
    session_id TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(post_id, session_id, type)
);

-- 3. REPORTS TABLE
-- Stores user reports for moderation
CREATE TABLE IF NOT EXISTS public.reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
    session_id TEXT NOT NULL,
    reason TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ==========================================
-- SMART MANAGEMENT: TRIGGERS & FUNCTIONS
-- ==========================================

-- Function to automatically increment likes_count in posts table
CREATE OR REPLACE FUNCTION public.handle_new_reaction()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.type = 'like' THEN
        UPDATE public.posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
    ELSIF NEW.type = 'funny' THEN
        UPDATE public.posts SET funny_count = funny_count + 1 WHERE id = NEW.post_id;
    ELSIF NEW.type = 'shocked' THEN
        UPDATE public.posts SET shocked_count = shocked_count + 1 WHERE id = NEW.post_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new reactions
CREATE TRIGGER on_reaction_added
    AFTER INSERT ON public.reactions
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_reaction();

-- ==========================================
-- SECURITY: ROW LEVEL SECURITY (RLS)
-- ==========================================

-- Enable RLS on all tables
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- Posts Policies
CREATE POLICY "Allow public read-only access to active posts" 
ON public.posts FOR SELECT 
USING (is_hidden = false AND expires_at > now());

CREATE POLICY "Allow anonymous post creation" 
ON public.posts FOR INSERT 
WITH CHECK (true);

-- Reactions Policies
CREATE POLICY "Allow anonymous reaction creation" 
ON public.reactions FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Allow public to see reactions" 
ON public.reactions FOR SELECT 
USING (true);

-- Reports Policies
CREATE POLICY "Allow anonymous report creation" 
ON public.reports FOR INSERT 
WITH CHECK (true);

-- ==========================================
-- PERFORMANCE: INDEXES
-- ==========================================
CREATE INDEX IF NOT EXISTS idx_posts_expires_at ON public.posts(expires_at);
CREATE INDEX IF NOT EXISTS idx_posts_category ON public.posts(category);
CREATE INDEX IF NOT EXISTS idx_reactions_post_id ON public.reactions(post_id);

-- 4. PLACES TABLE
-- Caches Nominatim search results and stores preset/user places
CREATE TABLE IF NOT EXISTS public.places (
    id TEXT PRIMARY KEY, -- For OSM: 'osm-{id}', For Preset/User: UUID
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'other', -- school, hospital, coaching, shop, area, market, other
    address TEXT,
    lat DECIMAL,
    lon DECIMAL,
    source TEXT NOT NULL DEFAULT 'external', -- 'preset', 'user', 'external'
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on places
ALTER TABLE public.places ENABLE ROW LEVEL SECURITY;

-- Places Policies
CREATE POLICY "Allow public read access to places" 
ON public.places FOR SELECT 
USING (true);

CREATE POLICY "Allow anonymous place creation" 
ON public.places FOR INSERT 
WITH CHECK (true);

-- Index for fast fuzzy search
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS idx_places_name_trgm ON public.places USING gin (name gin_trgm_ops);

-- PRESET DATA (Example subset, user should run full list in Supabase)
INSERT INTO public.places (id, name, category, address, lat, lon, source)
VALUES 
('p-1', 'Panipat Institute of Engineering & Technology (PIET)', 'college', '70 KM Milestone, GT Road, Samalkha', 29.2447, 76.9839, 'preset'),
('p-2', 'Arya College', 'college', 'GT Road, Panipat', 29.3954, 76.9682, 'preset'),
('p-3', 'SD College', 'college', 'GT Road, Panipat', 29.3876, 76.9721, 'preset'),
('p-4', 'Delhi Public School (DPS) Panipat City', 'school', 'GT Road, Panipat', 29.4200, 76.9800, 'preset'),
('p-5', 'Bal Vikas School', 'school', 'Model Town, Panipat', 29.3980, 76.9550, 'preset'),
('p-6', 'Prem Hospital', 'hospital', 'Bishnoi Colony, Panipat', 29.3910, 76.9650, 'preset'),
('p-7', 'Mittal Mega Mall', 'shop', 'Sector 25, Panipat', 29.4120, 76.9780, 'preset'),
('p-8', 'Model Town', 'area', 'Model Town, Panipat', 29.3900, 76.9500, 'preset'),
('p-9', 'Sanjay Chowk', 'area', 'GT Road, Panipat', 29.3950, 76.9650, 'preset')
ON CONFLICT (id) DO NOTHING;
