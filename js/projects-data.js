/**
 * PROJECTS DATA — the single source of truth for the cards in #projects-grid.
 *
 * main.js imports this array and renders one card per object. Next session, this
 * file can be swapped for a database query (Supabase / PostgreSQL) that returns
 * rows with the same shape — no HTML rewrite needed.
 *
 * Each project supports:
 *   id          unique slug used for accessible heading ids
 *   index       two-digit display number
 *   title       project name
 *   category    short uppercase-style label shown above the title
 *   year        year shown in the image corner
 *   impact      one-line outcome / summary (keep it short)
 *   description two-line explanation of what was built
 *   tech        array of technology names (rendered as tags)
 *   image       path to a 8:5 preview image
 *   imageAlt    descriptive alt text for the preview image
 *   liveUrl     public demo URL
 *   repoUrl     GitHub repository URL
 *
 * NOTE: This v1 ships with sample profile and project details so the layout is
 * complete. Replace the links, text and images with your real work before
 * sharing the site publicly.
 */
export const projects = [
  {
    id: 'campus-lost-found',
    index: '01',
    title: 'Campus Lost & Found',
    category: 'Campus web app',
    year: '2026',
    impact: 'Reuniting students with lost belongings, one post at a time.',
    description:
      'A mobile-first noticeboard where students report found items and claim their own. Includes search, category filters and a simple claim flow.',
    tech: ['HTML', 'CSS', 'JavaScript', 'PHP', 'MySQL'],
    image: 'assets/projects/lost-found.svg',
    imageAlt:
      'Campus Lost & Found interface preview showing a search bar, filter chips and two lost-and-found item cards.',
    liveUrl: 'https://campus-lost-found.vercel.app/',
    repoUrl: 'https://github.com/nahomtadesse/campus-lost-found',
  },
  {
    id: 'past-exam-hub',
    index: '02',
    title: 'Past Exam Hub',
    category: 'Study tool',
    year: '2025',
    impact: 'Past papers, organised and one search away.',
    description:
      'A searchable library of past exams filtered by course, year and semester — with bookmarks for the papers you want to revisit.',
    tech: ['HTML', 'CSS', 'JavaScript', 'JSON'],
    image: 'assets/projects/exam-hub.svg',
    imageAlt:
      'Past Exam Hub interface preview showing a search field, course filters and three downloadable exam papers.',
    liveUrl: 'https://past-exam-hub.vercel.app/',
    repoUrl: 'https://github.com/nahomtadesse/past-exam-hub',
  },
  {
    id: 'study-sprint',
    index: '03',
    title: 'Study Sprint',
    category: 'Productivity app',
    year: '2025',
    impact: 'A focus timer that turns big syllabi into small wins.',
    description:
      'A Pomodoro-style study tracker with daily tasks, session streaks and a clean dashboard that keeps distractions out of the way.',
    tech: ['JavaScript', 'CSS', 'localStorage'],
    image: 'assets/projects/study-sprint.svg',
    imageAlt:
      'Study Sprint interface preview showing a 25 minute focus timer, a daily task list and a 7 day streak badge.',
    liveUrl: 'https://study-sprint-nahom.vercel.app/',
    repoUrl: 'https://github.com/nahomtadesse/study-sprint',
  },
];
