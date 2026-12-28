# Bantamlak Abebe — Portfolio v1

A clean, responsive developer portfolio built with **vanilla HTML5, CSS3 and ES6 JavaScript** — no React, no Tailwind, no build step. It follows the Session 01 Launch mission: design it, build it locally, push it to GitHub, and ship it live.

> **Live URL:** add your deployed link here after shipping (for example `https://bantamlakabebe.vercel.app`)
> **GitHub repo:** add your repository link here after pushing

![Portfolio preview](assets/og-image.png)

> **Note on content:** This v1 ships with a complete sample persona —  Bantamlak Abebe, a Computer Science student at Ambo University, Woliso Campus — plus sample projects, links, an illustrated avatar and a one-page CV. Replace the details with your own real information before sharing the site publicly. Every place to customize is listed below.

---

## What's inside

- **Hero** — name, role, clear "View my projects" and "Download CV" actions, social links, plus a layered notebook-style ID card and code-snippet composition
- **Skills ticker** — animated strip of core skills (pauses on hover, respects reduced-motion)
- **About** — short bio, working-rule quote and a "quick snapshot" card
- **Toolkit** — four skill cards (frontend, backend & data, languages, tools) with technology tags
- **Projects** — three bento-style cards with custom preview art, impact line, tech tags and Live / Source links, all rendered from `js/projects-data.js`
- **Contact** — yellow notebook panel with email copy-to-clipboard, social links, and a validated form that opens the visitor's email app
- **Footer** — navigation, social links and build details
- **Details** — sticky header with scroll progress, active-section highlighting, mobile drawer menu, scroll-reveal animations, back-to-top button and a skip link

### Responsive & accessible

- Mobile-first layout tested from **320px** to **1440px+**
- Semantic landmarks (`header`, `nav`, `main`, `section`, `article`, `aside`, `footer`) and one `h1`
- Visible keyboard focus rings, skip-to-content link, accessible mobile menu (Escape / outside click)
- `prefers-reduced-motion` support for all animations and smooth scrolling
- Decorative art hidden from assistive tech; meaningful images have alt text
- Self-hosted fonts and images — zero external CDN requests at runtime

---

## Project structure

```text
portfolio/
├── index.html                 # Semantic structure and static content
├── css/
│   └── styles.css             # Design tokens, @font-face, layout, responsive rules
├── js/
│   ├── projects-data.js       # Projects array — the only file to swap for a DB later
│   └── main.js                # Renders #projects-grid and handles all interactions
├── assets/
│   ├── favicon.svg            # Yellow "N" monogram favicon
│   ├── portrait.svg           # Illustrated avatar used on the ID card
│   ├── og-image.png           # Social-sharing preview image
│   ├── Bantamlak_Abebe_CV.pdf   # Downloadable one-page CV
│   ├── fonts/
│   │   ├── plus-jakarta-sans-latin.woff2
│   │   └── jetbrains-mono-latin.woff2
│   └── projects/
│       ├── lost-found.svg     # Preview art for Campus Lost & Found
│       ├── exam-hub.svg       # Preview art for Past Exam Hub
│       └── study-sprint.svg   # Preview art for Study Sprint
├── .gitignore                 # Ignores secrets, logs and OS temp files
└── README.md                  # You are here
```

---

## Run it locally

ES modules need a real HTTP server — opening `index.html` by double-clicking (`file://`) will block `main.js`.

**Option 1 — VS Code Live Server (recommended in class)**

1. Open the project folder in VS Code (`File → Open Folder`).
2. Install the **Live Server** extension if you haven't already.
3. Right-click `index.html` → **Open with Live Server** (or click **Go Live** in the status bar).
4. Visit `http://127.0.0.1:5500`.

**Option 2 — Python's built-in server**

```bash
python -m http.server 5500
# then open http://localhost:5500
```

> If the page ever fails to load the module, a built-in fallback reveals all content after ~1.8 seconds and shows a reminder in the Projects section explaining how to serve the site locally.

---

## Make it yours

| What to change | Where |
| --- | --- |
| Name, role, bio, location, availability | `index.html` — hero, about, contact and footer |
| Social links, email, GitHub/LinkedIn URLs | `index.html` (several places) + `js/projects-data.js` |
| Projects, preview images and Live / Source links | `js/projects-data.js` (one object per card) |
| Project descriptions & tech tags | `js/projects-data.js` (`impact`, `description`, `tech`) |
| Avatar illustration | Replace `assets/portrait.svg` (or point the `<img>` to a real `assets/profile.jpg`) |
| CV download | Replace `assets/Nahom-Tadesse-CV.pdf` and update the filename in the download links |
| Colors, fonts, spacing, shadows | `css/styles.css` → `:root` design tokens |
| Page title, meta description, social preview | `<head>` in `index.html` + `assets/og-image.png` |
| Contact form recipient | `data-email="hello@nahomtadesse.dev"` on `#contact-form` |

### Design system

- **Palette (60 / 30 / 10):** 60% warm paper `#faf6ee`, 30% off-white surfaces `#fffdf7`, 10% single accent yellow `#f6c945`, with navy ink `#0b132b` for text and outlines
- **Fonts:** Plus Jakarta Sans (headings & body) + JetBrains Mono (labels, tags, code) — both self-hosted in `assets/fonts/`
- **Spacing:** 8px-based spacing rhythm, generous section padding, rounded cards with offset "sticker" shadows and dashed notebook details
- **No frameworks:** 1 HTML file, 1 CSS file, 2 JS modules

---

## Next class: static → dynamic database

The projects section is intentionally data-driven. When you're ready to connect Supabase / PostgreSQL:

1. Create `projects` and `messages` tables.
2. Replace the static array in `js/projects-data.js` with a query, keeping the same field names (`id`, `index`, `title`, `category`, `year`, `impact`, `description`, `tech`, `image`, `imageAlt`, `liveUrl`, `repoUrl`).
3. Keep `renderProjects()` in `js/main.js` — or make it `async` and pass the fetched rows into it.
4. Swap the contact form submit handler in `initContactForm()` for an `INSERT` into `messages` (keep the existing validation and status messages).

No HTML rewrite required.

---

## Ship it live

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "feat: build v1 static portfolio"
   git branch -M main
   git remote add origin https://github.com/YOUR_NAME/my-portfolio.git
   git push -u origin main
   ```
2. **Deploy (pick one)**
   - **Vercel** — import the repo, keep defaults, click **Deploy**. Every push auto-deploys.
   - **GitHub Pages** — repo **Settings → Pages → Branch: `main` / `(root)` → Save**. `index.html` is already in the root.
   - **Netlify Drop** — drag this folder onto `app.netlify.com/drop`.
3. **Check on a phone**, then post your live URL + repo link in the class Telegram group.
4. Update the two placeholder lines at the top of this README, and change `og:image` in `index.html` to `https://your-domain/assets/og-image.png` so social previews work everywhere.

---

## Credits

- Fonts: [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) and [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono), self-hosted under the SIL Open Font License.
- Illustrations, project previews, icons and favicon: hand-built SVG for this project.
- Icons: custom 24px line icons; GitHub and LinkedIn marks belong to their respective owners.

Built with vanilla HTML, CSS & JavaScript — Session 01, Notebook v1.0.
