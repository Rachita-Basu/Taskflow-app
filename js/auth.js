/**
 * Auth module: handles account registration, login, demo login,
 * session resolution, and SHA-256 password hashing (with fallback for file://).
 */
(function (global) {
  "use strict";

  const DEMO_EMAIL = "demo@taskflow.app";
  const DEMO_PASSWORD = "demo1234";

  /**
   * Pure-JS SHA-256 fallback used only when crypto.subtle is unavailable
   * (e.g., opening index.html directly over file://).
   */
  function sha256Fallback(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }

    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = "";
    const words = [];
    const asciiBitLength = ascii.length * 8;

    let hash = [];
    const k = [];
    let primeCounter = 0;
    const isComposite = {};

    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) {
          isComposite[i] = candidate;
        }
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }

    ascii += "\x80";
    while ((ascii.length % 64) - 56) ascii += "\x00";
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;

    for (let j = 0; j < words.length; ) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash;
      hash = hash.slice(0, 8);

      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15];
        const w2 = w[i - 2];
        const a = hash[0];
        const e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] =
            i < 16
              ? w[i]
              : (w[i - 16] +
                  (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                  w[i - 7] +
                  (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
                0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }

      for (let i = 0; i < 8; i++) {
        hash[i] = (hash[i] + oldHash[i]) | 0;
      }
    }

    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? "0" : "") + b.toString(16);
      }
    }
    return result;
  }

  async function hashPassword(password) {
    const input = `taskflow_salt_v1:${password}`;
    if (global.crypto && global.crypto.subtle && typeof TextEncoder !== "undefined") {
      try {
        const encoded = new TextEncoder().encode(input);
        const digest = await global.crypto.subtle.digest("SHA-256", encoded);
        return Array.from(new Uint8Array(digest))
          .map((byte) => byte.toString(16).padStart(2, "0"))
          .join("");
      } catch {
        return sha256Fallback(unescape(encodeURIComponent(input)));
      }
    }
    return sha256Fallback(unescape(encodeURIComponent(input)));
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  async function ensureDemoUser() {
    const users = global.TaskStorage.getUsers();
    const existing = users.find((u) => u.email === DEMO_EMAIL);
    if (existing) {
      global.TaskStorage.seedSampleTasksIfEmpty(existing.id);
      return existing;
    }

    const passwordHash = await hashPassword(DEMO_PASSWORD);
    const demoUser = {
      id: "user_demo",
      name: "Demo User",
      email: DEMO_EMAIL,
      passwordHash,
      createdAt: new Date().toISOString()
    };

    users.push(demoUser);
    global.TaskStorage.saveUsers(users);
    global.TaskStorage.seedSampleTasksIfEmpty(demoUser.id);
    return demoUser;
  }

  async function register({ name, email, password, confirmPassword }) {
    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (cleanName.length < 2) {
      throw new Error("Please enter your full name (at least 2 characters).");
    }
    if (!isValidEmail(cleanEmail)) {
      throw new Error("Please enter a valid email address.");
    }
    if (!password || password.length < 6) {
      throw new Error("Password must be at least 6 characters long.");
    }
    if (password !== confirmPassword) {
      throw new Error("Passwords do not match.");
    }

    const users = global.TaskStorage.getUsers();
    if (users.some((u) => u.email === cleanEmail)) {
      throw new Error("An account with this email already exists.");
    }

    const passwordHash = await hashPassword(password);
    const newUser = {
      id: global.TaskStorage.generateId("user"),
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    global.TaskStorage.saveUsers(users);
    global.TaskStorage.saveSession({ userId: newUser.id, loggedInAt: new Date().toISOString() }, true);

    return sanitizeUser(newUser);
  }

  async function login({ email, password, remember = true }) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      throw new Error("Please enter a valid email address.");
    }
    if (!password) {
      throw new Error("Please enter your password.");
    }

    if (cleanEmail === DEMO_EMAIL) {
      await ensureDemoUser();
    }

    const users = global.TaskStorage.getUsers();
    const user = users.find((u) => u.email === cleanEmail);
    if (!user) {
      throw new Error("No account found with that email.");
    }

    const passwordHash = await hashPassword(password);
    if (user.passwordHash !== passwordHash) {
      throw new Error("Incorrect password. Please try again.");
    }

    global.TaskStorage.saveSession({ userId: user.id, loggedInAt: new Date().toISOString() }, Boolean(remember));
    return sanitizeUser(user);
  }

  async function loginDemo() {
    const demoUser = await ensureDemoUser();
    global.TaskStorage.saveSession({ userId: demoUser.id, loggedInAt: new Date().toISOString() }, true);
    return sanitizeUser(demoUser);
  }

  function getCurrentUser() {
    const session = global.TaskStorage.getSession();
    if (!session) return null;
    const users = global.TaskStorage.getUsers();
    const user = users.find((u) => u.id === session.userId);
    return user ? sanitizeUser(user) : null;
  }

  function logout() {
    global.TaskStorage.clearSession();
  }

  function sanitizeUser(user) {
    return {
      id: user.id,
      name: user.name,
      email: user.email
    };
  }

  global.TaskAuth = {
    register,
    login,
    loginDemo,
    getCurrentUser,
    logout
  };
})(window);
