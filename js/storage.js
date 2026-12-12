/**
 * Storage module: manages persisted users, sessions, theme preference,
 * and per-user task lists in localStorage / sessionStorage.
 */
(function (global) {
  "use strict";

  const KEYS = {
    USERS: "taskflow_users_v1",
    SESSION: "taskflow_session_v1",
    TASKS_PREFIX: "taskflow_tasks_v1_",
    THEME: "taskflow_theme_v1"
  };

  function safeParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function generateId(prefix) {
    if (global.crypto && typeof global.crypto.randomUUID === "function") {
      return `${prefix}_${global.crypto.randomUUID()}`;
    }
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function formatDateInput(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function addDays(baseDate, days) {
    const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
    copy.setDate(copy.getDate() + days);
    return copy;
  }

  function getUsers() {
    const users = safeParse(localStorage.getItem(KEYS.USERS), []);
    return Array.isArray(users) ? users : [];
  }

  function saveUsers(users) {
    localStorage.setItem(KEYS.USERS, JSON.stringify(users));
  }

  function getSession() {
    const persistent = safeParse(localStorage.getItem(KEYS.SESSION), null);
    if (persistent && persistent.userId) return persistent;
    const temporary = safeParse(sessionStorage.getItem(KEYS.SESSION), null);
    return temporary && temporary.userId ? temporary : null;
  }

  function saveSession(session, remember) {
    clearSession();
    const serialized = JSON.stringify(session);
    if (remember) {
      localStorage.setItem(KEYS.SESSION, serialized);
    } else {
      sessionStorage.setItem(KEYS.SESSION, serialized);
    }
  }

  function clearSession() {
    localStorage.removeItem(KEYS.SESSION);
    sessionStorage.removeItem(KEYS.SESSION);
  }

  function getTasks(userId) {
    if (!userId) return [];
    const tasks = safeParse(localStorage.getItem(`${KEYS.TASKS_PREFIX}${userId}`), []);
    return Array.isArray(tasks) ? tasks : [];
  }

  function saveTasks(userId, tasks) {
    if (!userId) return;
    localStorage.setItem(`${KEYS.TASKS_PREFIX}${userId}`, JSON.stringify(tasks));
  }

  function seedSampleTasksIfEmpty(userId) {
    const existing = getTasks(userId);
    if (existing.length > 0) return;

    const today = new Date();
    const sampleTasks = [
      {
        id: generateId("task"),
        title: "Prepare sprint review presentation",
        description: "Summarize completed milestones, blockers, and next week's priorities.",
        priority: "high",
        status: "in-progress",
        deadline: formatDateInput(today),
        category: "Work",
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: generateId("task"),
        title: "Submit quarterly tax estimates",
        description: "Verify invoices and upload payment confirmation receipt.",
        priority: "high",
        status: "todo",
        deadline: formatDateInput(addDays(today, -1)),
        category: "Finance",
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: generateId("task"),
        title: "Review pull requests for auth module",
        description: "Check validation edge cases and responsive layout tests.",
        priority: "medium",
        status: "todo",
        deadline: formatDateInput(addDays(today, 2)),
        category: "Work",
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: generateId("task"),
        title: "Schedule annual health checkup",
        description: "Book morning slot before Friday.",
        priority: "low",
        status: "todo",
        deadline: formatDateInput(addDays(today, 6)),
        category: "Health",
        createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: generateId("task"),
        title: "Clean up project README and repository tags",
        description: "Verify setup steps and screenshot links before publishing.",
        priority: "medium",
        status: "completed",
        deadline: formatDateInput(addDays(today, -2)),
        category: "Personal",
        createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];

    saveTasks(userId, sampleTasks);
  }

  function getTheme() {
    const saved = localStorage.getItem(KEYS.THEME);
    if (saved === "light" || saved === "dark") return saved;
    if (global.matchMedia && global.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function saveTheme(theme) {
    localStorage.setItem(KEYS.THEME, theme);
  }

  global.TaskStorage = {
    generateId,
    formatDateInput,
    getUsers,
    saveUsers,
    getSession,
    saveSession,
    clearSession,
    getTasks,
    saveTasks,
    seedSampleTasksIfEmpty,
    getTheme,
    saveTheme
  };
})(window);
