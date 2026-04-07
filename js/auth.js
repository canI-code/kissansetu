// ═══════════════════════════════════════════════════════
// KISSANSETU — Auth Module (localStorage)
// ═══════════════════════════════════════════════════════

const USERS_KEY = 'ks_users';       // all registered users
const SESSION_KEY = 'ks_session';   // currently logged-in user

// ─── Helpers ──────────────────────────────────────────
function getUsers() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; }
  catch { return []; }
}
function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// ─── Public API ───────────────────────────────────────

/** Register a new user. Returns { success, message, user? } */
export function signup({ name, phone, password, language, state }) {
  const users = getUsers();

  // Validate
  if (!name || !phone || !password) {
    return { success: false, message: 'Name, phone and password are required.' };
  }
  if (phone.length < 10) {
    return { success: false, message: 'Enter a valid 10-digit phone number.' };
  }
  if (password.length < 4) {
    return { success: false, message: 'Password must be at least 4 characters.' };
  }

  // Check duplicate
  if (users.find(u => u.phone === phone)) {
    return { success: false, message: 'This phone number is already registered. Please login.' };
  }

  const user = {
    id: Date.now(),
    name,
    phone,
    password, // plain text OK for prototype
    language: language || 'en',
    state: state || '',
    createdAt: new Date().toISOString(),
    profile: {} // farmer profile data later
  };

  users.push(user);
  saveUsers(users);

  // Auto-login after signup
  setSession(user);

  return { success: true, message: 'Account created successfully!', user };
}

/** Login with phone + password. Returns { success, message, user? } */
export function login(phone, password) {
  const users = getUsers();
  const user = users.find(u => u.phone === phone);

  if (!user) {
    return { success: false, message: 'No account found with this phone number.' };
  }
  if (user.password !== password) {
    return { success: false, message: 'Incorrect password. Please try again.' };
  }

  setSession(user);
  return { success: true, message: 'Login successful!', user };
}

/** Logout current user */
export function logout() {
  localStorage.removeItem(SESSION_KEY);
}

/** Get currently logged-in user or null */
export function getCurrentUser() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)); }
  catch { return null; }
}

/** Check if user is logged in */
export function isLoggedIn() {
  return getCurrentUser() !== null;
}

/** Update the current user's profile data */
export function updateProfile(profileData) {
  const user = getCurrentUser();
  if (!user) return false;

  const users = getUsers();
  const idx = users.findIndex(u => u.id === user.id);
  if (idx === -1) return false;

  users[idx] = { ...users[idx], ...profileData };
  saveUsers(users);
  setSession(users[idx]);
  return true;
}

// ─── Internal ─────────────────────────────────────────
function setSession(user) {
  // Don't store password in session
  const safeUser = { ...user };
  delete safeUser.password;
  localStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
}
