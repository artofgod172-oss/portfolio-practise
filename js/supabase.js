/**
 * supabase.js — lightweight REST & Auth client for the portfolio's Supabase backend.
 * Uses native fetch() with the public publishable key; access is governed by RLS.
 */
export const SUPABASE_URL = 'https://lbnlrqvdczqqumidxwrq.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_JeuIJqERuGPGGv8M73-MUw_oIkSchJL';

const SESSION_STORAGE_KEY = 'nahom_portfolio_supabase_session';

const readStoredSession = () => {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeStoredSession = (session) => {
  try {
    if (session) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
};

export const getSession = () => readStoredSession();

export const getCurrentUser = () => readStoredSession()?.user || null;

const parseResponseBody = async (response) => {
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
};

const extractErrorMessage = (body, fallback) => {
  if (!body || typeof body !== 'object') return fallback;
  return body.msg || body.error_description || body.message || body.error || fallback;
};

const buildHeaders = (extra = {}, accessToken = null) => {
  const headers = {
    apikey: SUPABASE_KEY,
    ...extra,
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  } else if (SUPABASE_KEY.startsWith('eyJ')) {
    // Legacy anon JWT keys require Authorization; sb_publishable_* keys must omit it.
    headers.Authorization = `Bearer ${SUPABASE_KEY}`;
  }

  return headers;
};

export const refreshSession = async () => {
  const current = readStoredSession();
  if (!current?.refresh_token) {
    writeStoredSession(null);
    return null;
  }

  const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ refresh_token: current.refresh_token }),
  });

  const body = await parseResponseBody(response);
  if (!response.ok || !body?.access_token) {
    writeStoredSession(null);
    return null;
  }

  writeStoredSession(body);
  return body;
};

const ensureValidAccessToken = async () => {
  const session = readStoredSession();
  if (!session?.access_token) throw new Error('Please sign in first.');

  const expiresAtMs = session.expires_at ? session.expires_at * 1000 : 0;
  if (expiresAtMs && expiresAtMs - Date.now() < 30_000) {
    const refreshed = await refreshSession();
    if (!refreshed?.access_token) {
      throw new Error('Your session expired. Please sign in again.');
    }
    return refreshed.access_token;
  }

  return session.access_token;
};

const request = async (path, options = {}) => {
  const { auth = false, headers: extraHeaders = {}, ...fetchOptions } = options;
  let accessToken = auth ? await ensureValidAccessToken() : null;

  let response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...fetchOptions,
    headers: buildHeaders(extraHeaders, accessToken),
  });

  if (auth && response.status === 401) {
    const refreshed = await refreshSession();
    if (refreshed?.access_token) {
      accessToken = refreshed.access_token;
      response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
        ...fetchOptions,
        headers: buildHeaders(extraHeaders, accessToken),
      });
    }
  }

  const body = await parseResponseBody(response);
  if (!response.ok) {
    throw new Error(extractErrorMessage(body, `Supabase request failed (${response.status})`));
  }

  return body;
};

/* -------------------------------------------------------------------------- */
/*  Auth                                                                      */
/* -------------------------------------------------------------------------- */

export const signIn = async (email, password) => {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ email, password }),
  });

  const body = await parseResponseBody(response);
  if (!response.ok || !body?.access_token) {
    throw new Error(extractErrorMessage(body, 'Invalid email or password.'));
  }

  writeStoredSession(body);
  return body;
};

export const signOut = async () => {
  const session = readStoredSession();
  writeStoredSession(null);

  if (!session?.access_token) return;
  try {
    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: 'POST',
      headers: buildHeaders({ 'Content-Type': 'application/json' }, session.access_token),
    });
  } catch {
    // Local session is already cleared.
  }
};

/* -------------------------------------------------------------------------- */
/*  Public Portfolio Reads & Contact Submission                               */
/* -------------------------------------------------------------------------- */

export const fetchSiteContent = async () => {
  const rows = await request('site_content?slug=eq.default&limit=1');
  return Array.isArray(rows) && rows.length ? rows[0] : null;
};

/**
 * Fetch projects ordered by display_index and map columns to the card shape
 * expected by renderProjects() in main.js (while keeping numeric dbId for admin).
 */
export const fetchProjects = async () => {
  const rows = await request(
    'projects?select=id,slug,display_index,title,category,year,impact,description,tech,image,image_alt,live_url,repo_url&order=display_index.asc,id.asc'
  );

  return (rows || []).map((row) => ({
    dbId: row.id,
    id: row.slug,
    index: row.display_index,
    title: row.title,
    category: row.category,
    year: row.year,
    impact: row.impact,
    description: row.description,
    tech: Array.isArray(row.tech) ? row.tech : [],
    image: row.image,
    imageAlt: row.image_alt,
    liveUrl: row.live_url || '',
    repoUrl: row.repo_url || '',
  }));
};

/** Fetch skill cards ordered by display_index. */
export const fetchSkills = async () => {
  const rows = await request(
    'skills?select=id,display_index,icon,title,description,tags&order=display_index.asc,id.asc'
  );

  return (rows || []).map((row) => ({
    dbId: row.id,
    index: row.display_index,
    icon: row.icon,
    title: row.title,
    description: row.description,
    tags: Array.isArray(row.tags) ? row.tags : [],
  }));
};

/** Insert a visitor message into contact_messages (INSERT-only RLS for anon). */
export const submitContactMessage = async ({ name, email, message }) => {
  await request('contact_messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ name, email, message }),
  });
};

/* -------------------------------------------------------------------------- */
/*  Authenticated Admin CRUD                                                  */
/* -------------------------------------------------------------------------- */

export const saveSiteContent = async (payload) => {
  const updated = await request('site_content?slug=eq.default', {
    method: 'PATCH',
    auth: true,
    headers: {
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({
      ...payload,
      updated_at: new Date().toISOString(),
    }),
  });

  if (Array.isArray(updated) && updated.length) return updated[0];

  const inserted = await request('site_content', {
    method: 'POST',
    auth: true,
    headers: {
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({ slug: 'default', ...payload }),
  });

  return Array.isArray(inserted) ? inserted[0] : inserted;
};

export const createProject = async (project) => {
  const rows = await request('projects', {
    method: 'POST',
    auth: true,
    headers: {
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(project),
  });
  return Array.isArray(rows) ? rows[0] : rows;
};

export const updateProject = async (dbId, project) => {
  const rows = await request(`projects?id=eq.${encodeURIComponent(dbId)}`, {
    method: 'PATCH',
    auth: true,
    headers: {
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(project),
  });
  return Array.isArray(rows) ? rows[0] : rows;
};

export const deleteProject = async (dbId) => {
  await request(`projects?id=eq.${encodeURIComponent(dbId)}`, {
    method: 'DELETE',
    auth: true,
    headers: { Prefer: 'return=minimal' },
  });
};

export const createSkill = async (skill) => {
  const rows = await request('skills', {
    method: 'POST',
    auth: true,
    headers: {
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(skill),
  });
  return Array.isArray(rows) ? rows[0] : rows;
};

export const updateSkill = async (dbId, skill) => {
  const rows = await request(`skills?id=eq.${encodeURIComponent(dbId)}`, {
    method: 'PATCH',
    auth: true,
    headers: {
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(skill),
  });
  return Array.isArray(rows) ? rows[0] : rows;
};

export const deleteSkill = async (dbId) => {
  await request(`skills?id=eq.${encodeURIComponent(dbId)}`, {
    method: 'DELETE',
    auth: true,
    headers: { Prefer: 'return=minimal' },
  });
};

export const fetchContactMessages = async () => {
  return (
    (await request(
      'contact_messages?select=id,name,email,message,created_at&order=created_at.desc',
      { auth: true }
    )) || []
  );
};

export const deleteContactMessage = async (id) => {
  await request(`contact_messages?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    auth: true,
    headers: { Prefer: 'return=minimal' },
  });
};
