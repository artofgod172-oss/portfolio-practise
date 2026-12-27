/**
 * admin.js — authenticated portfolio CMS backed by Supabase Auth + PostgREST.
 */
import {
  createProject,
  createSkill,
  deleteContactMessage,
  deleteProject,
  deleteSkill,
  fetchContactMessages,
  fetchProjects,
  fetchSiteContent,
  fetchSkills,
  getCurrentUser,
  refreshSession,
  saveSiteContent,
  signIn,
  signOut,
  updateProject,
  updateSkill,
} from './supabase.js';

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

const escapeHTML = (value = '') =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return entities[character];
  });

const splitCommaList = (value) =>
  String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const splitLineList = (value) =>
  String(value || '')
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const state = {
  siteContent: null,
  projects: [],
  skills: [],
  messages: [],
};

const showStatus = (message, isError = false) => {
  const banner = $('#admin-status');
  if (!banner) return;
  if (!message) {
    banner.hidden = true;
    banner.textContent = '';
    banner.classList.remove('is-error');
    return;
  }
  banner.hidden = false;
  banner.textContent = message;
  banner.classList.toggle('is-error', isError);
};

/* -------------------------------------------------------------------------- */
/*  Auth UI                                                                   */
/* -------------------------------------------------------------------------- */
const setAuthenticatedView = (user) => {
  const authPanel = $('#auth-panel');
  const dashboard = $('#admin-dashboard');
  const signOutBtn = $('#sign-out-btn');
  const userPill = $('#admin-user-pill');

  const signedIn = Boolean(user);
  if (authPanel) authPanel.hidden = signedIn;
  if (dashboard) dashboard.hidden = !signedIn;
  if (signOutBtn) signOutBtn.hidden = !signedIn;
  if (userPill) {
    userPill.hidden = !signedIn;
    userPill.textContent = user?.email ? `Signed in: ${user.email}` : '';
  }
};

/* -------------------------------------------------------------------------- */
/*  Site Content Form                                                         */
/* -------------------------------------------------------------------------- */
const SITE_TEXT_FIELDS = [
  'brand_mark',
  'brand_name',
  'brand_tld',
  'full_name',
  'role_eyebrow',
  'hero_title',
  'hero_lead',
  'hero_note',
  'pass_no',
  'portrait_url',
  'pass_role',
  'pass_location',
  'pass_class_year',
  'sticker_text',
  'code_role',
  'code_learning',
  'code_motto',
  'about_title',
  'about_lead',
  'about_bio_1',
  'about_bio_2',
  'about_quote',
  'about_quote_cite',
  'snapshot_based_in',
  'snapshot_education',
  'snapshot_focus',
  'snapshot_learning',
  'snapshot_availability',
  'snapshot_foot',
  'skills_title',
  'skills_aside',
  'skills_note_label',
  'skills_note_text',
  'projects_title',
  'projects_aside',
  'contact_title',
  'contact_lead',
  'email',
  'cv_url',
  'github_url',
  'linkedin_url',
  'footer_bio',
  'footer_meta',
];

const populateSiteContentForm = (content) => {
  if (!content) return;
  SITE_TEXT_FIELDS.forEach((field) => {
    const input = $(`#sc-${field}`);
    if (input) input.value = content[field] ?? '';
  });

  const stackInput = $('#sc-code_stack');
  if (stackInput) {
    stackInput.value = Array.isArray(content.code_stack) ? content.code_stack.join(', ') : '';
  }

  const tickerInput = $('#sc-ticker_items');
  if (tickerInput) {
    tickerInput.value = Array.isArray(content.ticker_items) ? content.ticker_items.join('\n') : '';
  }
};

const readSiteContentPayload = () => {
  const payload = {};
  SITE_TEXT_FIELDS.forEach((field) => {
    const input = $(`#sc-${field}`);
    if (input) payload[field] = input.value.trim();
  });
  payload.code_stack = splitCommaList($('#sc-code_stack')?.value);
  payload.ticker_items = splitLineList($('#sc-ticker_items')?.value);
  return payload;
};

/* -------------------------------------------------------------------------- */
/*  Projects List & Form                                                      */
/* -------------------------------------------------------------------------- */
const resetProjectForm = () => {
  $('#project-form')?.reset();
  $('#project-db-id').value = '';
  $('#project-form-heading').textContent = 'Add project';
  $('#project-form-badge').textContent = 'New';
  $('#save-project-btn').textContent = 'Save project';
  $('#cancel-project-btn').hidden = true;
  const nextIndex = String(state.projects.length + 1).padStart(2, '0');
  $('#pf-display_index').value = nextIndex;
  $('#pf-year').value = String(new Date().getFullYear());
};

const fillProjectForm = (project) => {
  $('#project-db-id').value = project.dbId;
  $('#pf-display_index').value = project.index || '';
  $('#pf-year').value = project.year || '';
  $('#pf-title').value = project.title || '';
  $('#pf-slug').value = project.id || '';
  $('#pf-category').value = project.category || '';
  $('#pf-impact').value = project.impact || '';
  $('#pf-description').value = project.description || '';
  $('#pf-tech').value = (project.tech || []).join(', ');
  $('#pf-image').value = project.image || '';
  $('#pf-image_alt').value = project.imageAlt || '';
  $('#pf-live_url').value = project.liveUrl || '';
  $('#pf-repo_url').value = project.repoUrl || '';

  $('#project-form-heading').textContent = `Editing: ${project.title}`;
  $('#project-form-badge').textContent = `Edit #${project.index}`;
  $('#save-project-btn').textContent = 'Update project';
  $('#cancel-project-btn').hidden = false;
  $('#pf-title').focus();
};

const renderProjectsList = () => {
  const list = $('#projects-list');
  const countBadge = $('#projects-count');
  if (countBadge) countBadge.textContent = String(state.projects.length);
  if (!list) return;

  if (!state.projects.length) {
    list.innerHTML = '<p class="admin-empty">No projects in Supabase yet. Add one on the right.</p>';
    return;
  }

  list.innerHTML = state.projects
    .map(
      (project) => `
        <article class="admin-item">
          <div class="admin-item__top">
            <div>
              <p class="admin-item__meta">${escapeHTML(project.index)} · ${escapeHTML(project.category)} · ${escapeHTML(project.year)}</p>
              <h3 class="admin-item__title">${escapeHTML(project.title)}</h3>
            </div>
          </div>
          <p class="admin-item__desc">${escapeHTML(project.impact)}</p>
          <div class="admin-item__actions">
            <button class="btn btn--small btn--ghost" type="button" data-edit-project="${project.dbId}">Edit</button>
            <button class="btn btn--small btn--danger" type="button" data-delete-project="${project.dbId}">Delete</button>
          </div>
        </article>`
    )
    .join('');
};

/* -------------------------------------------------------------------------- */
/*  Skills List & Form                                                        */
/* -------------------------------------------------------------------------- */
const resetSkillForm = () => {
  $('#skill-form')?.reset();
  $('#skill-db-id').value = '';
  $('#skill-form-heading').textContent = 'Add skill card';
  $('#skill-form-badge').textContent = 'New';
  $('#save-skill-btn').textContent = 'Save skill card';
  $('#cancel-skill-btn').hidden = true;
  $('#sf-display_index').value = String(state.skills.length + 1).padStart(2, '0');
};

const fillSkillForm = (skill) => {
  $('#skill-db-id').value = skill.dbId;
  $('#sf-display_index').value = skill.index || '';
  $('#sf-icon').value = skill.icon || 'code';
  $('#sf-title').value = skill.title || '';
  $('#sf-description').value = skill.description || '';
  $('#sf-tags').value = (skill.tags || []).join(', ');

  $('#skill-form-heading').textContent = `Editing: ${skill.title}`;
  $('#skill-form-badge').textContent = `Edit #${skill.index}`;
  $('#save-skill-btn').textContent = 'Update skill card';
  $('#cancel-skill-btn').hidden = false;
  $('#sf-title').focus();
};

const renderSkillsList = () => {
  const list = $('#skills-list');
  const countBadge = $('#skills-count');
  if (countBadge) countBadge.textContent = String(state.skills.length);
  if (!list) return;

  if (!state.skills.length) {
    list.innerHTML = '<p class="admin-empty">No skill cards in Supabase yet. Add one on the right.</p>';
    return;
  }

  list.innerHTML = state.skills
    .map(
      (skill) => `
        <article class="admin-item">
          <p class="admin-item__meta">${escapeHTML(skill.index)} · icon: ${escapeHTML(skill.icon)}</p>
          <h3 class="admin-item__title">${escapeHTML(skill.title)}</h3>
          <p class="admin-item__desc">${escapeHTML(skill.tags.join(', '))}</p>
          <div class="admin-item__actions">
            <button class="btn btn--small btn--ghost" type="button" data-edit-skill="${skill.dbId}">Edit</button>
            <button class="btn btn--small btn--danger" type="button" data-delete-skill="${skill.dbId}">Delete</button>
          </div>
        </article>`
    )
    .join('');
};

/* -------------------------------------------------------------------------- */
/*  Messages Inbox                                                            */
/* -------------------------------------------------------------------------- */
const renderMessagesList = () => {
  const list = $('#messages-list');
  const countBadge = $('#messages-count');
  if (countBadge) countBadge.textContent = String(state.messages.length);
  if (!list) return;

  if (!state.messages.length) {
    list.innerHTML = '<p class="admin-empty">No messages received yet.</p>';
    return;
  }

  list.innerHTML = state.messages
    .map((msg) => {
      const sentAt = msg.created_at ? new Date(msg.created_at).toLocaleString() : '';
      const mailto = `mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(`Re: Message from ${msg.name}`)}`;
      return `
        <article class="admin-item">
          <p class="admin-item__meta">${escapeHTML(msg.email)}${sentAt ? ` · ${escapeHTML(sentAt)}` : ''}</p>
          <h3 class="admin-item__title">${escapeHTML(msg.name)}</h3>
          <p class="admin-item__desc">${escapeHTML(msg.message)}</p>
          <div class="admin-item__actions">
            <a class="btn btn--small btn--ghost" href="${mailto}">Reply by email</a>
            <button class="btn btn--small btn--danger" type="button" data-delete-message="${msg.id}">Delete</button>
          </div>
        </article>`;
    })
    .join('');
};

/* -------------------------------------------------------------------------- */
/*  Data Loading                                                              */
/* -------------------------------------------------------------------------- */
const loadAllData = async () => {
  showStatus('Loading data from Supabase…');
  const warnings = [];

  try {
    state.siteContent = await fetchSiteContent();
    if (state.siteContent) {
      populateSiteContentForm(state.siteContent);
    } else {
      warnings.push('site_content table is empty (run supabase-full-cms.sql to seed it)');
    }
  } catch (error) {
    warnings.push(`site_content: ${error.message}`);
  }

  try {
    state.projects = await fetchProjects();
    renderProjectsList();
    resetProjectForm();
  } catch (error) {
    warnings.push(`projects: ${error.message}`);
  }

  try {
    state.skills = await fetchSkills();
    renderSkillsList();
    resetSkillForm();
  } catch (error) {
    warnings.push(`skills: ${error.message}`);
  }

  try {
    state.messages = await fetchContactMessages();
    renderMessagesList();
  } catch (error) {
    warnings.push(`contact_messages: ${error.message}`);
  }

  if (warnings.length) {
    showStatus(`Loaded with warnings — ${warnings.join(' | ')}`, true);
  } else {
    showStatus('');
  }
};

/* -------------------------------------------------------------------------- */
/*  Event Wiring                                                              */
/* -------------------------------------------------------------------------- */
const initTabs = () => {
  const tabs = $$('.admin-tab');
  const panels = $$('.admin-panel');

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      panels.forEach((panel) => {
        panel.hidden = panel.id !== `panel-${target}`;
      });
    });
  });
};

const initEvents = () => {
  // Login
  $('#login-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = $('#login-email').value.trim();
    const password = $('#login-password').value;
    const status = $('#login-status');
    const btn = $('#login-submit');

    status.textContent = '';
    status.classList.remove('is-error');

    if (!email || !password) {
      status.textContent = 'Please enter both your email and password.';
      status.classList.add('is-error');
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Signing in…';

    try {
      const session = await signIn(email, password);
      setAuthenticatedView(session.user);
      await loadAllData();
    } catch (error) {
      status.textContent = error.message || 'Sign in failed.';
      status.classList.add('is-error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Sign in';
    }
  });

  // Sign out & refresh
  $('#sign-out-btn')?.addEventListener('click', async () => {
    await signOut();
    showStatus('');
    setAuthenticatedView(null);
  });

  $('#refresh-all-btn')?.addEventListener('click', loadAllData);

  // Save site_content
  $('#site-content-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const btn = $('#save-site-btn');
    btn.disabled = true;
    btn.textContent = 'Saving…';

    try {
      const payload = readSiteContentPayload();
      state.siteContent = await saveSiteContent(payload);
      showStatus('Site & profile content saved! Open "View portfolio" to see it live.');
    } catch (error) {
      showStatus(`Could not save site content: ${error.message}`, true);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save site content';
    }
  });

  // Auto-generate slug when typing a new project title
  $('#pf-title')?.addEventListener('input', (event) => {
    if ($('#project-db-id').value) return;
    const slugInput = $('#pf-slug');
    if (slugInput && !slugInput.dataset.touched) {
      slugInput.value = slugify(event.target.value);
    }
  });
  $('#pf-slug')?.addEventListener('input', (event) => {
    event.target.dataset.touched = event.target.value ? 'true' : '';
  });

  $('#new-project-btn')?.addEventListener('click', () => {
    $('#pf-slug').dataset.touched = '';
    resetProjectForm();
    $('#pf-title').focus();
  });

  $('#cancel-project-btn')?.addEventListener('click', resetProjectForm);

  // Project create / update
  $('#project-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const dbId = $('#project-db-id').value;
    const btn = $('#save-project-btn');
    const title = $('#pf-title').value.trim();

    const payload = {
      display_index: $('#pf-display_index').value.trim(),
      year: $('#pf-year').value.trim(),
      title,
      slug: slugify($('#pf-slug').value || title),
      category: $('#pf-category').value.trim(),
      impact: $('#pf-impact').value.trim(),
      description: $('#pf-description').value.trim(),
      tech: splitCommaList($('#pf-tech').value),
      image: $('#pf-image').value.trim(),
      image_alt: $('#pf-image_alt').value.trim(),
      live_url: $('#pf-live_url').value.trim() || null,
      repo_url: $('#pf-repo_url').value.trim() || null,
    };

    btn.disabled = true;
    btn.textContent = dbId ? 'Updating…' : 'Saving…';

    try {
      if (dbId) {
        await updateProject(dbId, payload);
        showStatus(`Updated project "${payload.title}".`);
      } else {
        await createProject(payload);
        showStatus(`Added project "${payload.title}".`);
      }
      state.projects = await fetchProjects();
      renderProjectsList();
      resetProjectForm();
    } catch (error) {
      showStatus(`Could not save project: ${error.message}`, true);
    } finally {
      btn.disabled = false;
      btn.textContent = dbId ? 'Update project' : 'Save project';
    }
  });

  // Project list actions
  $('#projects-list')?.addEventListener('click', async (event) => {
    const editBtn = event.target.closest('[data-edit-project]');
    if (editBtn) {
      const target = state.projects.find((p) => String(p.dbId) === editBtn.dataset.editProject);
      if (target) fillProjectForm(target);
      return;
    }

    const delBtn = event.target.closest('[data-delete-project]');
    if (delBtn) {
      const target = state.projects.find((p) => String(p.dbId) === delBtn.dataset.deleteProject);
      if (!target || !window.confirm(`Delete project "${target.title}"?`)) return;
      try {
        await deleteProject(target.dbId);
        state.projects = await fetchProjects();
        renderProjectsList();
        resetProjectForm();
        showStatus(`Deleted project "${target.title}".`);
      } catch (error) {
        showStatus(`Could not delete project: ${error.message}`, true);
      }
    }
  });

  // Skill create / update
  $('#new-skill-btn')?.addEventListener('click', () => {
    resetSkillForm();
    $('#sf-title').focus();
  });
  $('#cancel-skill-btn')?.addEventListener('click', resetSkillForm);

  $('#skill-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const dbId = $('#skill-db-id').value;
    const btn = $('#save-skill-btn');

    const payload = {
      display_index: $('#sf-display_index').value.trim(),
      icon: $('#sf-icon').value,
      title: $('#sf-title').value.trim(),
      description: $('#sf-description').value.trim(),
      tags: splitCommaList($('#sf-tags').value),
    };

    btn.disabled = true;
    btn.textContent = dbId ? 'Updating…' : 'Saving…';

    try {
      if (dbId) {
        await updateSkill(dbId, payload);
        showStatus(`Updated skill card "${payload.title}".`);
      } else {
        await createSkill(payload);
        showStatus(`Added skill card "${payload.title}".`);
      }
      state.skills = await fetchSkills();
      renderSkillsList();
      resetSkillForm();
    } catch (error) {
      showStatus(`Could not save skill card: ${error.message}`, true);
    } finally {
      btn.disabled = false;
      btn.textContent = dbId ? 'Update skill card' : 'Save skill card';
    }
  });

  // Skill list actions
  $('#skills-list')?.addEventListener('click', async (event) => {
    const editBtn = event.target.closest('[data-edit-skill]');
    if (editBtn) {
      const target = state.skills.find((s) => String(s.dbId) === editBtn.dataset.editSkill);
      if (target) fillSkillForm(target);
      return;
    }

    const delBtn = event.target.closest('[data-delete-skill]');
    if (delBtn) {
      const target = state.skills.find((s) => String(s.dbId) === delBtn.dataset.deleteSkill);
      if (!target || !window.confirm(`Delete skill card "${target.title}"?`)) return;
      try {
        await deleteSkill(target.dbId);
        state.skills = await fetchSkills();
        renderSkillsList();
        resetSkillForm();
        showStatus(`Deleted skill card "${target.title}".`);
      } catch (error) {
        showStatus(`Could not delete skill card: ${error.message}`, true);
      }
    }
  });

  // Messages actions
  $('#refresh-messages-btn')?.addEventListener('click', async () => {
    try {
      state.messages = await fetchContactMessages();
      renderMessagesList();
      showStatus('Messages reloaded.');
    } catch (error) {
      showStatus(`Could not load messages: ${error.message}`, true);
    }
  });

  $('#messages-list')?.addEventListener('click', async (event) => {
    const delBtn = event.target.closest('[data-delete-message]');
    if (!delBtn) return;
    if (!window.confirm('Delete this message permanently?')) return;

    try {
      await deleteContactMessage(delBtn.dataset.deleteMessage);
      state.messages = await fetchContactMessages();
      renderMessagesList();
      showStatus('Message deleted.');
    } catch (error) {
      showStatus(`Could not delete message: ${error.message}`, true);
    }
  });
};

/* -------------------------------------------------------------------------- */
/*  Boot                                                                      */
/* -------------------------------------------------------------------------- */
const boot = async () => {
  initTabs();
  initEvents();

  let user = getCurrentUser();
  if (user) {
    const refreshed = await refreshSession();
    user = refreshed?.user || null;
  }

  setAuthenticatedView(user);
  if (user) {
    await loadAllData();
  }
};

boot();
