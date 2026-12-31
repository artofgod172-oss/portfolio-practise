-- ============================================================================
-- Full Portfolio CMS Extension for Supabase (site_content + Admin RLS)
-- Paste and Run this in the Supabase SQL Editor after your initial setup.
-- ============================================================================

-- 1. SITE CONTENT TABLE (Hero, About, Snapshot, Ticker, Section Headings, Footer)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_content (
  id                    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug                  TEXT NOT NULL UNIQUE,

  -- Brand & Identity
  brand_mark            TEXT NOT NULL,
  brand_name            TEXT NOT NULL,
  brand_tld             TEXT NOT NULL,
  full_name             TEXT NOT NULL,
  role_eyebrow          TEXT NOT NULL,

  -- Hero Copy & Links
  hero_title            TEXT NOT NULL,
  hero_lead             TEXT NOT NULL,
  hero_note             TEXT NOT NULL,
  cv_url                TEXT NOT NULL,
  github_url            TEXT NOT NULL,
  linkedin_url          TEXT NOT NULL,
  email                 TEXT NOT NULL,

  -- Hero Student Pass & Code Snippet
  pass_no               TEXT NOT NULL,
  portrait_url          TEXT NOT NULL,
  pass_role             TEXT NOT NULL,
  pass_location         TEXT NOT NULL,
  pass_class_year       TEXT NOT NULL,
  code_role             TEXT NOT NULL,
  code_stack            TEXT[] NOT NULL DEFAULT '{}',
  code_learning         TEXT NOT NULL,
  code_motto            TEXT NOT NULL,
  sticker_text          TEXT NOT NULL,

  -- Ticker
  ticker_items          TEXT[] NOT NULL DEFAULT '{}',

  -- About & Quick Snapshot
  about_title           TEXT NOT NULL,
  about_lead            TEXT NOT NULL,
  about_bio_1           TEXT NOT NULL,
  about_bio_2           TEXT NOT NULL,
  about_quote           TEXT NOT NULL,
  about_quote_cite      TEXT NOT NULL,
  snapshot_based_in     TEXT NOT NULL,
  snapshot_education    TEXT NOT NULL,
  snapshot_focus        TEXT NOT NULL,
  snapshot_learning     TEXT NOT NULL,
  snapshot_availability TEXT NOT NULL,
  snapshot_foot         TEXT NOT NULL,

  -- Skills Header & Note
  skills_title          TEXT NOT NULL,
  skills_aside          TEXT NOT NULL,
  skills_note_label     TEXT NOT NULL,
  skills_note_text      TEXT NOT NULL,

  -- Projects Header
  projects_title        TEXT NOT NULL,
  projects_aside        TEXT NOT NULL,

  -- Contact & Footer
  contact_title         TEXT NOT NULL,
  contact_lead          TEXT NOT NULL,
  footer_bio            TEXT NOT NULL,
  footer_meta           TEXT NOT NULL,

  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. SEED DEFAULT SITE CONTENT (Pre-filled from your existing index.html)
-- ----------------------------------------------------------------------------
INSERT INTO public.site_content (
  slug,
  brand_mark,
  brand_name,
  brand_tld,
  full_name,
  role_eyebrow,
  hero_title,
  hero_lead,
  hero_note,
  cv_url,
  github_url,
  linkedin_url,
  email,
  pass_no,
  portrait_url,
  pass_role,
  pass_location,
  pass_class_year,
  code_role,
  code_stack,
  code_learning,
  code_motto,
  sticker_text,
  ticker_items,
  about_title,
  about_lead,
  about_bio_1,
  about_bio_2,
  about_quote,
  about_quote_cite,
  snapshot_based_in,
  snapshot_education,
  snapshot_focus,
  snapshot_learning,
  snapshot_availability,
  snapshot_foot,
  skills_title,
  skills_aside,
  skills_note_label,
  skills_note_text,
  projects_title,
  projects_aside,
  contact_title,
  contact_lead,
  footer_bio,
  footer_meta
)
VALUES (
  'default',
  'B',
  'bantamlak',
  '.dev',
  'Bantamlak Abebe',
  'IT Student & Front-End Developer',
  E'I build {useful}\n{things} for the web.',
  'An Information Technology student at Ambo University, Woliso Campus, turning ideas into clean, accessible web experiences with HTML, CSS and vanilla JavaScript.',
  'Based in Woliso, Ethiopia · Open to remote internships',
  'assets/Bantamlak_Abebe_CV.pdf',
  'https://github.com/artofgod172-oss',
  'https://www.linkedin.com/in/bantamlak-abebe-016944379',
  'artofgod172@gmail.com',
  'No. 001',
  'assets/portrait.svg',
  'IT Student · Front-End Developer',
  'Woliso, ET',
  'Class of ''27',
  'IT student',
  ARRAY['HTML', 'CSS', 'JS'],
  'backend & cybersecurity',
  'ship & refine',
  'OPEN TO INTERNSHIPS • LET''S BUILD • ',
  ARRAY[
    'HTML5 & semantic markup',
    'CSS3 & responsive layout',
    'JavaScript (ES6+)',
    'C++ fundamentals',
    'Java & OOP',
    'PHP & MySQL',
    'Git & GitHub workflow',
    'Accessible by default'
  ],
  'A student by day, {builder} by instinct.',
  'I like the moment an idea stops being a sketch and starts working in a browser — clean layout, clear words, and code that behaves on every screen.',
  'I''m Bantamlak Abebe, a second-year Information Technology student at Ambo University, Woliso Campus. My first taste of building for the web was a tiny HTML page for a class assignment; since then I''ve been hooked on turning campus problems into small, useful web apps.',
  'Right now I''m sharpening my front-end fundamentals with vanilla HTML, CSS and JavaScript while strengthening my backend base in C++, Java, PHP and SQL. Next on the list: connecting this portfolio to a real database.',
  '“Keep it simple. Make it accessible. Ship it.”',
  '— my working rule',
  'Woliso, Ethiopia',
  'BSc Computer Science, Ambo University',
  'Front-end & web fundamentals',
  'Backend & Cybersecurity',
  'Open to internships & team projects',
  'Notebook open · Currently building in public',
  'The tools I {build} with.',
  'A solid front-end core, a growing backend toolkit, and enough C++ and Java to understand what happens under the hood.',
  'Currently levelling up',
  'PostgreSQL & Supabase — turning this static portfolio into a database-backed app next.',
  'Built, broken, fixed, {shipped.}',
  'Three projects that started as coursework or campus annoyances and ended up as working software. Each one taught me something the next one benefited from.',
  'Have a project in mind? {Let’s build it.}',
  'I''m looking for internships, starter freelance projects and teammates for campus hackathons. Tell me what you''re working on — I usually reply within a day or two.',
  'Computer Science student and front-end developer based in Woliso, Ethiopia. Building useful things, one notebook page at a time.',
  'Notebook v1.0 · Session 01 build'
)
ON CONFLICT (slug) DO NOTHING;

-- 3. RLS & POLICIES (Public read, Authenticated admin write)
-- ----------------------------------------------------------------------------
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;

-- site_content: public read, authenticated write
DROP POLICY IF EXISTS "Allow public read access to site_content" ON public.site_content;
CREATE POLICY "Allow public read access to site_content"
  ON public.site_content
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow authenticated insert on site_content" ON public.site_content;
CREATE POLICY "Allow authenticated insert on site_content"
  ON public.site_content
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated update on site_content" ON public.site_content;
CREATE POLICY "Allow authenticated update on site_content"
  ON public.site_content
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- projects: authenticated write
DROP POLICY IF EXISTS "Allow authenticated insert on projects" ON public.projects;
CREATE POLICY "Allow authenticated insert on projects"
  ON public.projects
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated update on projects" ON public.projects;
CREATE POLICY "Allow authenticated update on projects"
  ON public.projects
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated delete on projects" ON public.projects;
CREATE POLICY "Allow authenticated delete on projects"
  ON public.projects
  FOR DELETE
  TO authenticated
  USING (true);

-- skills: authenticated write
DROP POLICY IF EXISTS "Allow authenticated insert on skills" ON public.skills;
CREATE POLICY "Allow authenticated insert on skills"
  ON public.skills
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated update on skills" ON public.skills;
CREATE POLICY "Allow authenticated update on skills"
  ON public.skills
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated delete on skills" ON public.skills;
CREATE POLICY "Allow authenticated delete on skills"
  ON public.skills
  FOR DELETE
  TO authenticated
  USING (true);

-- contact_messages: authenticated read & delete (anon remains INSERT-only)
DROP POLICY IF EXISTS "Allow authenticated read on contact_messages" ON public.contact_messages;
CREATE POLICY "Allow authenticated read on contact_messages"
  ON public.contact_messages
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow authenticated delete on contact_messages" ON public.contact_messages;
CREATE POLICY "Allow authenticated delete on contact_messages"
  ON public.contact_messages
  FOR DELETE
  TO authenticated
  USING (true);

-- 4. GRANTS
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON public.site_content TO anon, authenticated;
GRANT INSERT, UPDATE ON public.site_content TO authenticated;

GRANT INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.skills TO authenticated;
GRANT SELECT, DELETE ON public.contact_messages TO authenticated;

GRANT USAGE ON SEQUENCE public.site_content_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.projects_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.skills_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE public.contact_messages_id_seq TO authenticated;
