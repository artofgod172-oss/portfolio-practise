/**
 * main.js — renders the project cards and wires up every interaction.
 * Vanilla ES modules only: no frameworks, no build step.
 */
import { projects } from './projects-data.js';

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

/* -------------------------------------------------------------------------- */
/*  1. Projects — render cards from js/projects-data.js                       */
/* -------------------------------------------------------------------------- */
const renderProjects = () => {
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
      const tags = project.tech
        .map((technology) => `<li>${escapeHTML(technology)}</li>`)
        .join('');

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
              <a
                class="project-link project-link--primary"
                href="${escapeHTML(project.liveUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open the live demo of ${title} (opens in a new tab)"
              >Live demo ${icon('external')}</a>
              <a
                class="project-link"
                href="${escapeHTML(project.repoUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="View the source code of ${title} on GitHub (opens in a new tab)"
              >Source code ${icon('github', 'icon--fill')}</a>
            </div>
          </div>
        </article>`;
    })
    .join('');
};

/* -------------------------------------------------------------------------- */
/*  2. Reveal on scroll                                                       */
/* -------------------------------------------------------------------------- */
const initReveal = () => {
  const items = $$('.reveal');

  // Respect reduced-motion preferences or browsers without IntersectionObserver.
  if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) {
    items.forEach((item) => item.classList.add('is-visible'));
    return;
  }

  const revealIfAboveFold = (item) => {
    const rect = item.getBoundingClientRect();
    return rect.top < window.innerHeight * 0.98;
  };

  const observer = new IntersectionObserver(
    (entries, revealObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -2% 0px', threshold: 0.01 }
  );

  items.forEach((item) => {
    if (revealIfAboveFold(item)) {
      item.classList.add('is-visible');
    } else {
      observer.observe(item);
    }
  });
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
/*  5. Contact form — validates fields, then hands off to the user's mail app */
/* -------------------------------------------------------------------------- */
const initContactForm = () => {
  const form = $('#contact-form');
  if (!form) return;

  const status = $('#form-status');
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

  form.addEventListener('submit', (event) => {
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
    const recipient = form.dataset.email || 'hello@nahomtadesse.dev';
    const subject = encodeURIComponent(`Hello Nahom — a message from ${name}`);
    const body = encodeURIComponent(`${message}\n\n— ${name}\n${email}`);

    setStatus('Opening your email app with the message ready to send…');
    window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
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
  renderProjects();
  initReveal();
  initNavigation();
  initCopyEmail();
  initContactForm();
  initYear();

  // Tells the inline <head> fallback that the module loaded successfully.
  window.__portfolioReady = true;
};

init();
