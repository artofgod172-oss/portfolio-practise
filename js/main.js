/**
 * main.js — loads portfolio data from Supabase, renders dynamic cards and wires up interactions.
 * Vanilla ES modules only: no frameworks, no build step.
 */
import { projects as fallbackProjects } from './projects-data.js';
import { fetchProjects, fetchSiteContent, fetchSkills, submitContactMessage } from './supabase.js';

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Escape dynamic values before placing them into an HTML template. */
const escapeHTML = (value = '') =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return entities[character];
  });

/** Build an inline SVG that references a symbol from the sprite in index.html. */
const icon = (name, extraClass = '') =>
  `<svg class="icon${extraClass ? ` ${extraClass}` : ''}" aria-hidden="true"><use href="#icon-${name}"></use></svg>`;

/** Render plain text safely, converting newlines to <br> and {word} to highlighted marker spans. */
const formatMarkedText = (value = '') =>
  escapeHTML(value)
    .replace(/\r?\n/g, '<br>')
    .replace(/\{([^}]+)\}/g, '<span class="marker">$1</span>');

/** Allow only http(s), mailto, or relative asset paths in dynamic href/src attributes. */
const safeUrl = (value = '') => {
  const trimmed = String(value).trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|assets\/|\.\/|\/)/i.test(trimmed)) return trimmed;
  return '';
};

/* -------------------------------------------------------------------------- */
/*  1. Reveal on scroll                                                       */
/* -------------------------------------------------------------------------- */
let revealObserver = null;

const observeRevealItems = (scope = document) => {
  const items = $$('.reveal:not(.is-visible)', scope);
  if (!items.length) return;

  if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) {
    items.forEach((item) => item.classList.add('is-visible'));
    return;
  }

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -2% 0px', threshold: 0.01 }
    );
  }

  items.forEach((item) => {
    const rect = item.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.98) {
      item.classList.add('is-visible');
    } else {
      revealObserver.observe(item);
    }
  });
};

/* -------------------------------------------------------------------------- */
/*  2. Projects & Skills — render cards from Supabase (with local fallback)   */
/* -------------------------------------------------------------------------- */
const renderProjects = (projects) => {
  const grid = $('#projects-grid');
  if (!grid) return;

  if (!projects.length) {
    grid.innerHTML =
      '<p class="projects-noscript">New projects are on the way — check back soon.</p>';
    return;
  }

  grid.innerHTML = projects
    .map((project, index) => {
      const title = escapeHTML(project.title);
      const titleId = `project-title-${escapeHTML(project.id)}`;
      const tags = (project.tech || [])
        .map((technology) => `<li>${escapeHTML(technology)}</li>`)
        .join('');

      const liveLink = project.liveUrl
        ? `<a
                class="project-link project-link--primary"
                href="${escapeHTML(project.liveUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open the live demo of ${title} (opens in a new tab)"
              >Live demo ${icon('external')}</a>`
        : '';

      const repoLink = project.repoUrl
        ? `<a
                class="project-link"
                href="${escapeHTML(project.repoUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="View the source code of ${title} on GitHub (opens in a new tab)"
              >Source code ${icon('github', 'icon--fill')}</a>`
        : '';

      return `
        <article class="project-card reveal" style="--reveal-delay: ${index * 80}ms" aria-labelledby="${titleId}">
          <div class="project-card__media">
            <img
              src="${escapeHTML(project.image)}"
              alt="${escapeHTML(project.imageAlt)}"
              width="800"
              height="500"
              loading="lazy"
              decoding="async"
            >
            <span class="project-card__index" aria-hidden="true">${escapeHTML(project.index)}</span>
            <span class="project-card__year" aria-hidden="true">${escapeHTML(project.year)}</span>
          </div>
          <div class="project-card__body">
            <p class="project-card__category">${escapeHTML(project.category)}</p>
            <h3 class="project-card__title" id="${titleId}">${title}</h3>
            <p class="project-card__impact">${escapeHTML(project.impact)}</p>
            <p class="project-card__desc">${escapeHTML(project.description)}</p>
            <ul class="tag-list project-card__tags" aria-label="${title} tech stack">${tags}</ul>
            <div class="project-card__links">
              ${liveLink}
              ${repoLink}
            </div>
          </div>
        </article>`;
    })
    .join('');

  observeRevealItems(grid);
};

const renderSkills = (skills) => {
  const grid = $('#skills-grid');
  if (!grid || !skills.length) return;

  grid.innerHTML = skills
    .map((skill, index) => {
      const title = escapeHTML(skill.title);
      const delay = index ? ` style="--reveal-delay: ${index * 70}ms"` : '';
      const tags = (skill.tags || [])
        .map((tag) => `<li>${escapeHTML(tag).replace(' (learning)', ' <em>(learning)</em>')}</li>`)
        .join('');

      return `
        <article class="skill-card reveal"${delay}>
          <div class="skill-card__top">
            <span class="skill-card__icon" aria-hidden="true">${icon(escapeHTML(skill.icon || 'code'))}</span>
            <span class="skill-card__num" aria-hidden="true">${escapeHTML(skill.index)}</span>
          </div>
          <h3 class="skill-card__title">${title}</h3>
          <p class="skill-card__desc">${escapeHTML(skill.description)}</p>
          <ul class="tag-list" aria-label="${title}">${tags}</ul>
        </article>`;
    })
    .join('');

  observeRevealItems(grid);
};

const loadProjects = async () => {
  try {
    const rows = await fetchProjects();
    renderProjects(rows);
  } catch (error) {
    console.warn('Could not load projects from Supabase, using local fallback:', error);
    renderProjects(fallbackProjects);
  }
};

const loadSkills = async () => {
  try {
    const rows = await fetchSkills();
    if (rows.length) renderSkills(rows);
  } catch (error) {
    console.warn('Could not load skills from Supabase, keeping static markup:', error);
  }
};

const applySiteContent = (content) => {
  if (!content) return;

  const markedFields = new Set([
    'hero_title',
    'about_title',
    'skills_title',
    'projects_title',
    'contact_title',
  ]);

  Object.entries(content).forEach(([key, value]) => {
    if (value == null || typeof value === 'object') return;
    if (key === 'portrait_url') {
      const img = $('[data-content="portrait_url"]');
      const url = safeUrl(value);
      if (img && url) img.src = url;
      return;
    }

    const targets = $$(`[data-content="${key}"]`);
    if (!targets.length) return;

    targets.forEach((element) => {
      if (markedFields.has(key)) {
        element.innerHTML = formatMarkedText(value);
      } else {
        element.textContent = String(value);
      }
    });
  });

  if (content.full_name && content.pass_role) {
    document.title = `${content.full_name} — ${content.pass_role}`;
  }

  const linkMap = {
    cv: safeUrl(content.cv_url),
    github: safeUrl(content.github_url),
    linkedin: safeUrl(content.linkedin_url),
    email: content.email ? `mailto:${String(content.email).trim()}` : '',
  };

  Object.entries(linkMap).forEach(([type, href]) => {
    if (!href) return;
    $$(`[data-link="${type}"]`).forEach((anchor) => {
      anchor.setAttribute('href', href);
    });
  });

  if (content.email) {
    const trimmedEmail = String(content.email).trim();
    const form = $('#contact-form');
    if (form) form.dataset.email = trimmedEmail;
    $$('[data-copy-email]').forEach((button) => {
      button.dataset.copyEmail = trimmedEmail;
    });
  }

  const codeEl = $('#hero-code-snippet');
  if (codeEl) {
    const varName = escapeHTML(
      (content.brand_name || 'bantamlak').toLowerCase().replace(/[^a-z0-9_]/g, '') || 'dev'
    );
    const stackItems = Array.isArray(content.code_stack) ? content.code_stack : [];
    const stackCode = stackItems
      .map((item) => `<span class="tok-str">"${escapeHTML(item)}"</span>`)
      .join('<span class="tok-punc">, </span>');

    codeEl.innerHTML = `<code><span class="tok-key">const</span> <span class="tok-var">${varName}</span> <span class="tok-punc">=</span> <span class="tok-punc">{</span>
  <span class="tok-prop">role</span><span class="tok-punc">:</span> <span class="tok-str">"${escapeHTML(content.code_role)}"</span><span class="tok-punc">,</span>
  <span class="tok-prop">stack</span><span class="tok-punc">:</span> <span class="tok-punc">[</span>${stackCode}<span class="tok-punc">],</span>
  <span class="tok-prop">learning</span><span class="tok-punc">:</span> <span class="tok-str">"${escapeHTML(content.code_learning)}"</span><span class="tok-punc">,</span>
  <span class="tok-prop">motto</span><span class="tok-punc">:</span> <span class="tok-str">"${escapeHTML(content.code_motto)}"</span>
<span class="tok-punc">};</span></code>`;
  }

  const tickerTrack = $('#ticker-track');
  if (tickerTrack && Array.isArray(content.ticker_items) && content.ticker_items.length) {
    const itemsHTML = content.ticker_items
      .map(
        (item) =>
          `<li>${escapeHTML(item)}</li><li class="ticker__star" aria-hidden="true">✦</li>`
      )
      .join('');
    tickerTrack.innerHTML = `
      <ul class="ticker__group">${itemsHTML}</ul>
      <ul class="ticker__group" aria-hidden="true">${itemsHTML}</ul>`;
  }
};

const loadSiteContent = async () => {
  try {
    const content = await fetchSiteContent();
    if (content) applySiteContent(content);
  } catch (error) {
    console.warn('Could not load site_content from Supabase, keeping static markup:', error);
  }
};

/* -------------------------------------------------------------------------- */
/*  3. Header: mobile nav, scroll progress, active section, back-to-top       */
/* -------------------------------------------------------------------------- */
const initNavigation = () => {
  const header = $('#site-header');
  const nav = $('#primary-nav');
  const toggle = $('#nav-toggle');
  const progressBar = $('#scroll-progress-bar');
  const backToTop = $('#back-to-top');
  const navLinks = $$('.nav-link');
  const sections = ['about', 'skills', 'projects', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  const desktopQuery = window.matchMedia('(min-width: 901px)');

  if (!header || !nav || !toggle) return;

  /* ---------- Mobile navigation ---------- */
  const setNavOpen = (open, { moveFocus = true } = {}) => {
    nav.classList.toggle('is-open', open);
    header.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');

    if (open && moveFocus) {
      const firstLink = $('a', nav);
      if (firstLink) firstLink.focus();
    }
  };

  toggle.addEventListener('click', () => {
    setNavOpen(!nav.classList.contains('is-open'));
  });

  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setNavOpen(false, { moveFocus: false });
  });

  document.addEventListener('click', (event) => {
    if (!nav.classList.contains('is-open')) return;
    if (!header.contains(event.target)) setNavOpen(false, { moveFocus: false });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setNavOpen(false, { moveFocus: false });
      toggle.focus();
    }
  });

  const handleDesktopChange = (event) => {
    if (event.matches) setNavOpen(false, { moveFocus: false });
  };

  if (typeof desktopQuery.addEventListener === 'function') {
    desktopQuery.addEventListener('change', handleDesktopChange);
  } else if (typeof desktopQuery.addListener === 'function') {
    desktopQuery.addListener(handleDesktopChange);
  }

  /* ---------- Scroll-driven UI ---------- */
  let activeSectionId = '';
  let ticking = false;

  const updateActiveLink = (scrollPosition) => {
    const headerOffset = header.offsetHeight + 110;
    let currentId = '';

    sections.forEach((section) => {
      const sectionTop = section.getBoundingClientRect().top + scrollPosition;
      if (sectionTop - headerOffset <= scrollPosition) currentId = section.id;
    });

    // If we've reached the bottom of the page, keep the final section active.
    const atBottom =
      window.innerHeight + scrollPosition >= document.documentElement.scrollHeight - 2;
    if (atBottom && sections.length) currentId = sections[sections.length - 1].id;

    if (currentId === activeSectionId) return;
    activeSectionId = currentId;

    navLinks.forEach((link) => {
      const isActive = link.getAttribute('href') === `#${currentId}`;
      link.classList.toggle('is-active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  const updateScrollUI = () => {
    const scrollPosition = window.scrollY || document.documentElement.scrollTop;
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollableHeight > 0 ? Math.min(1, Math.max(0, scrollPosition / scrollableHeight)) : 0;

    if (progressBar) progressBar.style.transform = `scaleX(${progress})`;
    header.classList.toggle('is-scrolled', scrollPosition > 10);
    if (backToTop) backToTop.hidden = scrollPosition < 560;

    updateActiveLink(scrollPosition);
  };

  const requestScrollUpdate = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      updateScrollUI();
      ticking = false;
    });
  };

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate);
  window.addEventListener('load', requestScrollUpdate);
  updateScrollUI();

  /* ---------- Back to top ---------- */
  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion.matches ? 'auto' : 'smooth',
      });
    });
  }
};

/* -------------------------------------------------------------------------- */
/*  4. Copy email address                                                     */
/* -------------------------------------------------------------------------- */
const copyTextToClipboard = async (text) => {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }

  // Fallback for browsers / contexts without the async Clipboard API.
  const helper = document.createElement('textarea');
  helper.value = text;
  helper.setAttribute('readonly', '');
  helper.style.position = 'fixed';
  helper.style.top = '-9999px';
  helper.style.opacity = '0';
  document.body.appendChild(helper);
  helper.select();

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } finally {
    helper.remove();
  }

  if (!copied) throw new Error('Copy command was not supported.');
};

const initCopyEmail = () => {
  const buttons = $$('[data-copy-email]');
  const liveRegion = $('#copy-status');
  if (!buttons.length) return;

  buttons.forEach((button) => {
    const email = button.dataset.copyEmail;
    const label = $('.copy-btn__label', button);
    let resetTimer;

    const resetButton = () => {
      button.classList.remove('is-copied');
      if (label) label.textContent = 'Copy';
      button.setAttribute('aria-label', 'Copy email address to clipboard');
    };

    button.addEventListener('click', async () => {
      window.clearTimeout(resetTimer);

      try {
        await copyTextToClipboard(email);
        button.classList.add('is-copied');
        if (label) label.textContent = 'Copied!';
        button.setAttribute('aria-label', 'Email address copied');
        if (liveRegion) liveRegion.textContent = `Email address ${email} copied to clipboard.`;
        resetTimer = window.setTimeout(resetButton, 2200);
      } catch (error) {
        if (liveRegion) {
          liveRegion.textContent = `Could not copy automatically. Please select ${email} and copy it manually.`;
        }
      }
    });
  });
};

/* -------------------------------------------------------------------------- */
/*  5. Contact form — validates fields and inserts into Supabase              */
/* -------------------------------------------------------------------------- */
const initContactForm = () => {
  const form = $('#contact-form');
  if (!form) return;

  const status = $('#form-status');
  const submitButton = $('.contact-form__submit', form);
  const defaultSubmitHTML = submitButton ? submitButton.innerHTML : '';
  const fields = {
    name: {
      input: $('#contact-name'),
      error: $('#name-error'),
      validate: (value) =>
        value.trim().length >= 2 ? '' : 'Please enter at least 2 characters.',
    },
    email: {
      input: $('#contact-email'),
      error: $('#email-error'),
      validate: (value) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
          ? ''
          : 'Please enter a valid email address (e.g. you@example.com).',
    },
    message: {
      input: $('#contact-message'),
      error: $('#message-error'),
      validate: (value) =>
        value.trim().length >= 10
          ? ''
          : 'Please add a few more details (at least 10 characters).',
    },
  };

  const entries = Object.values(fields).filter((field) => field.input && field.error);

  const setStatus = (message, isError = false) => {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle('is-error', isError);
  };

  const setSubmitting = (submitting) => {
    if (!submitButton) return;
    submitButton.disabled = submitting;
    submitButton.setAttribute('aria-busy', String(submitting));
    submitButton.innerHTML = submitting
      ? 'Sending…'
      : defaultSubmitHTML;
  };

  const setFieldError = (field, message) => {
    const wrapper = field.input.closest('.field');
    if (wrapper) wrapper.classList.toggle('is-invalid', Boolean(message));
    field.input.setAttribute('aria-invalid', message ? 'true' : 'false');
    field.error.textContent = message;
  };

  entries.forEach((field) => {
    field.input.addEventListener('input', () => {
      if (field.error.textContent) setFieldError(field, '');
      if (status && status.classList.contains('is-error')) setStatus('');
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    let firstInvalid = null;

    entries.forEach((field) => {
      const message = field.validate(field.input.value);
      setFieldError(field, message);
      if (message && !firstInvalid) firstInvalid = field.input;
    });

    if (firstInvalid) {
      setStatus('Please fix the highlighted fields and try again.', true);
      firstInvalid.focus();
      return;
    }

    const name = fields.name.input.value.trim();
    const email = fields.email.input.value.trim();
    const message = fields.message.input.value.trim();
    const fallbackEmail = form.dataset.email || 'artofgod172@gmail.com';

    setSubmitting(true);
    setStatus('Sending your message…');

    try {
      await submitContactMessage({ name, email, message });
      form.reset();
      setStatus(`Thanks, ${name}! Your message has been sent.`);
    } catch (error) {
      console.error('Could not save contact message to Supabase:', error);
      setStatus(
        `Could not send right now. Please try again or email ${fallbackEmail} directly.`,
        true
      );
    } finally {
      setSubmitting(false);
    }
  });
};

/* -------------------------------------------------------------------------- */
/*  6. Footer year                                                            */
/* -------------------------------------------------------------------------- */
const initYear = () => {
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
};

/* -------------------------------------------------------------------------- */
/*  Boot                                                                      */
/* -------------------------------------------------------------------------- */
const init = () => {
  observeRevealItems();
  initNavigation();
  initCopyEmail();
  initContactForm();
  initYear();

  // Tells the inline <head> fallback that the module loaded successfully.
  window.__portfolioReady = true;

  loadSiteContent();
  loadProjects();
  loadSkills();
};

init();
