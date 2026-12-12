/**
 * Application controller: connects authentication, task CRUD state,
 * filters/sorting, modals, and theme switching.
 */
(function (global) {
  "use strict";

  const state = {
    user: null,
    tasks: [],
    pendingDeleteId: null,
    filters: {
      search: "",
      status: "all",
      priority: "all",
      sortBy: "priority-desc"
    }
  };

  const els = {};

  function cacheElements() {
    els.authView = document.getElementById("auth-view");
    els.dashboardView = document.getElementById("dashboard-view");

    els.tabLogin = document.getElementById("tab-login");
    els.tabRegister = document.getElementById("tab-register");
    els.loginForm = document.getElementById("login-form");
    els.registerForm = document.getElementById("register-form");
    els.loginError = document.getElementById("login-error");
    els.registerError = document.getElementById("register-error");
    els.demoLoginBtn = document.getElementById("demo-login-btn");

    els.userAvatar = document.getElementById("user-avatar");
    els.userNameDisplay = document.getElementById("user-name-display");
    els.userEmailDisplay = document.getElementById("user-email-display");
    els.greetingTitle = document.getElementById("greeting-title");
    els.todayDateLabel = document.getElementById("today-date-label");
    els.logoutBtn = document.getElementById("logout-btn");

    els.searchInput = document.getElementById("search-input");
    els.filterStatus = document.getElementById("filter-status");
    els.filterPriority = document.getElementById("filter-priority");
    els.sortBy = document.getElementById("sort-by");
    els.taskList = document.getElementById("task-list");
    els.newTaskBtn = document.getElementById("new-task-btn");
    els.emptyAddBtn = document.getElementById("empty-add-btn");
    els.clearCompletedBtn = document.getElementById("clear-completed-btn");

    els.taskModal = document.getElementById("task-modal");
    els.modalTitle = document.getElementById("modal-title");
    els.taskForm = document.getElementById("task-form");
    els.taskFormError = document.getElementById("task-form-error");
    els.taskId = document.getElementById("task-id");
    els.taskTitle = document.getElementById("task-title");
    els.taskDescription = document.getElementById("task-description");
    els.taskPriority = document.getElementById("task-priority");
    els.taskStatus = document.getElementById("task-status");
    els.taskDeadline = document.getElementById("task-deadline");
    els.taskCategory = document.getElementById("task-category");

    els.confirmModal = document.getElementById("confirm-modal");
    els.confirmMessage = document.getElementById("confirm-message");
    els.confirmDeleteBtn = document.getElementById("confirm-delete-btn");
  }

  function showFormError(el, message) {
    if (!message) {
      el.textContent = "";
      el.classList.add("is-hidden");
      return;
    }
    el.textContent = message;
    el.classList.remove("is-hidden");
  }

  function switchAuthTab(mode) {
    const isLogin = mode === "login";
    els.tabLogin.classList.toggle("is-active", isLogin);
    els.tabLogin.setAttribute("aria-selected", String(isLogin));
    els.tabRegister.classList.toggle("is-active", !isLogin);
    els.tabRegister.setAttribute("aria-selected", String(!isLogin));

    els.loginForm.classList.toggle("is-hidden", !isLogin);
    els.registerForm.classList.toggle("is-hidden", isLogin);
    showFormError(els.loginError, "");
    showFormError(els.registerError, "");
  }

  function enterDashboard(user) {
    state.user = user;
    state.tasks = global.TaskStorage.getTasks(user.id);

    const firstName = user.name.split(/\s+/)[0] || user.name;
    els.userAvatar.textContent = global.TaskUI.getInitials(user.name);
    els.userNameDisplay.textContent = user.name;
    els.userEmailDisplay.textContent = user.email;
    els.greetingTitle.textContent = `${firstName}'s Workspace`;
    els.todayDateLabel.textContent = new Date().toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    });

    els.authView.classList.add("is-hidden");
    els.dashboardView.classList.remove("is-hidden");
    renderDashboard();
  }

  function enterAuth() {
    state.user = null;
    state.tasks = [];
    els.loginForm.reset();
    els.registerForm.reset();
    document.getElementById("login-remember").checked = true;
    showFormError(els.loginError, "");
    showFormError(els.registerError, "");
    switchAuthTab("login");

    els.dashboardView.classList.add("is-hidden");
    els.authView.classList.remove("is-hidden");
  }

  function renderDashboard() {
    global.TaskUI.renderStats(state.tasks);
    const visible = global.TaskUI.filterAndSortTasks(state.tasks, state.filters);
    global.TaskUI.renderTaskList(visible, state.tasks.length);
  }

  function persistAndRender() {
    if (!state.user) return;
    global.TaskStorage.saveTasks(state.user.id, state.tasks);
    renderDashboard();
  }

  function openTaskModal(task = null) {
    showFormError(els.taskFormError, "");
    if (task) {
      els.modalTitle.textContent = "Edit Task";
      els.taskId.value = task.id;
      els.taskTitle.value = task.title;
      els.taskDescription.value = task.description || "";
      els.taskPriority.value = task.priority || "medium";
      els.taskStatus.value = task.status || "todo";
      els.taskDeadline.value = task.deadline || global.TaskStorage.formatDateInput(new Date());
      els.taskCategory.value = task.category || "";
    } else {
      els.modalTitle.textContent = "New Task";
      els.taskId.value = "";
      els.taskForm.reset();
      els.taskPriority.value = "medium";
      els.taskStatus.value = "todo";
      els.taskDeadline.value = global.TaskStorage.formatDateInput(new Date());
    }
    els.taskModal.classList.remove("is-hidden");
    els.taskTitle.focus();
  }

  function closeTaskModal() {
    els.taskModal.classList.add("is-hidden");
    showFormError(els.taskFormError, "");
  }

  function openConfirmModal(task) {
    state.pendingDeleteId = task.id;
    els.confirmMessage.textContent = `Delete "${task.title}"? This action cannot be undone.`;
    els.confirmModal.classList.remove("is-hidden");
    els.confirmDeleteBtn.focus();
  }

  function closeConfirmModal() {
    state.pendingDeleteId = null;
    els.confirmModal.classList.add("is-hidden");
  }

  function handleSaveTask(event) {
    event.preventDefault();
    const id = els.taskId.value.trim();
    const title = els.taskTitle.value.trim();
    const description = els.taskDescription.value.trim();
    const priority = els.taskPriority.value;
    const status = els.taskStatus.value;
    const deadline = els.taskDeadline.value;
    const category = els.taskCategory.value.trim();

    if (!title) {
      showFormError(els.taskFormError, "Please enter a task title.");
      els.taskTitle.focus();
      return;
    }

    if (!deadline) {
      showFormError(els.taskFormError, "Please choose a deadline date.");
      els.taskDeadline.focus();
      return;
    }

    const nowIso = new Date().toISOString();

    if (id) {
      const idx = state.tasks.findIndex((t) => t.id === id);
      if (idx !== -1) {
        const wasCompleted = state.tasks[idx].status === "completed";
        state.tasks[idx] = {
          ...state.tasks[idx],
          title,
          description,
          priority,
          status,
          deadline,
          category,
          updatedAt: nowIso
        };
        persistAndRender();
        closeTaskModal();
        if (!wasCompleted && status === "completed") {
          global.TaskUI.showCatPopup();
        } else {
          global.TaskUI.showToast("Task updated.", "success");
        }
      }
    } else {
      const newTask = {
        id: global.TaskStorage.generateId("task"),
        title,
        description,
        priority,
        status,
        deadline,
        category,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      state.tasks.unshift(newTask);
      persistAndRender();
      closeTaskModal();
      if (status === "completed") {
        global.TaskUI.showCatPopup();
      } else {
        global.TaskUI.showToast("Task added.", "success");
      }
    }
  }

  function handleTaskListClick(event) {
    const actionBtn = event.target.closest("[data-action]");
    if (!actionBtn) return;

    const card = actionBtn.closest("[data-task-id]");
    if (!card) return;

    const taskId = card.getAttribute("data-task-id");
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;

    const action = actionBtn.getAttribute("data-action");

    if (action === "toggle") {
      const nextStatus = task.status === "completed" ? "todo" : "completed";
      task.status = nextStatus;
      task.updatedAt = new Date().toISOString();
      persistAndRender();
      if (nextStatus === "completed") {
        global.TaskUI.showCatPopup();
      } else {
        global.TaskUI.showToast("Task moved back to active.");
      }
    } else if (action === "edit") {
      openTaskModal(task);
    } else if (action === "delete") {
      openConfirmModal(task);
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "dark" ? "light" : "dark";
    global.TaskUI.applyTheme(next);
    global.TaskStorage.saveTheme(next);
  }

  function bindEvents() {
    els.tabLogin.addEventListener("click", () => switchAuthTab("login"));
    els.tabRegister.addEventListener("click", () => switchAuthTab("register"));

    document.querySelectorAll(".toggle-password").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = document.getElementById(btn.getAttribute("data-target"));
        if (!input) return;
        const showing = input.type === "text";
        input.type = showing ? "password" : "text";
        btn.textContent = showing ? "Show" : "Hide";
      });
    });

    els.loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      showFormError(els.loginError, "");
      try {
        const user = await global.TaskAuth.login({
          email: document.getElementById("login-email").value,
          password: document.getElementById("login-password").value,
          remember: document.getElementById("login-remember").checked
        });
        enterDashboard(user);
        global.TaskUI.showToast(`Welcome back, ${user.name}!`, "success");
      } catch (err) {
        showFormError(els.loginError, err.message);
      }
    });

    els.registerForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      showFormError(els.registerError, "");
      try {
        const user = await global.TaskAuth.register({
          name: document.getElementById("register-name").value,
          email: document.getElementById("register-email").value,
          password: document.getElementById("register-password").value,
          confirmPassword: document.getElementById("register-confirm").value
        });
        enterDashboard(user);
        global.TaskUI.showToast("Account created! Start adding tasks.", "success");
      } catch (err) {
        showFormError(els.registerError, err.message);
      }
    });

    els.demoLoginBtn.addEventListener("click", async () => {
      try {
        const user = await global.TaskAuth.loginDemo();
        enterDashboard(user);
        global.TaskUI.showToast("Signed in with Demo Account.", "success");
      } catch (err) {
        showFormError(els.loginError, err.message);
      }
    });

    els.logoutBtn.addEventListener("click", () => {
      global.TaskAuth.logout();
      enterAuth();
      global.TaskUI.showToast("Signed out.");
    });

    document.getElementById("auth-theme-toggle").addEventListener("click", toggleTheme);
    document.getElementById("dashboard-theme-toggle").addEventListener("click", toggleTheme);

    els.searchInput.addEventListener("input", (e) => {
      state.filters.search = e.target.value;
      renderDashboard();
    });

    els.filterStatus.addEventListener("change", (e) => {
      state.filters.status = e.target.value;
      renderDashboard();
    });

    els.filterPriority.addEventListener("change", (e) => {
      state.filters.priority = e.target.value;
      renderDashboard();
    });

    els.sortBy.addEventListener("change", (e) => {
      state.filters.sortBy = e.target.value;
      renderDashboard();
    });

    els.newTaskBtn.addEventListener("click", () => openTaskModal());
    els.emptyAddBtn.addEventListener("click", () => openTaskModal());

    els.clearCompletedBtn.addEventListener("click", () => {
      const before = state.tasks.length;
      state.tasks = state.tasks.filter((t) => t.status !== "completed");
      const removed = before - state.tasks.length;
      if (removed > 0) {
        persistAndRender();
        global.TaskUI.showToast(`Cleared ${removed} completed task${removed === 1 ? "" : "s"}.`);
      }
    });

    els.taskList.addEventListener("click", handleTaskListClick);
    els.taskForm.addEventListener("submit", handleSaveTask);

    document.getElementById("close-modal-btn").addEventListener("click", closeTaskModal);
    document.getElementById("cancel-modal-btn").addEventListener("click", closeTaskModal);
    els.taskModal.addEventListener("click", (e) => {
      if (e.target === els.taskModal) closeTaskModal();
    });

    document.getElementById("close-confirm-btn").addEventListener("click", closeConfirmModal);
    document.getElementById("cancel-delete-btn").addEventListener("click", closeConfirmModal);
    els.confirmModal.addEventListener("click", (e) => {
      if (e.target === els.confirmModal) closeConfirmModal();
    });

    els.confirmDeleteBtn.addEventListener("click", () => {
      if (!state.pendingDeleteId) return;
      state.tasks = state.tasks.filter((t) => t.id !== state.pendingDeleteId);
      persistAndRender();
      closeConfirmModal();
      global.TaskUI.showToast("Task deleted.");
    });

    document.getElementById("close-cat-popup-btn").addEventListener("click", () => {
      global.TaskUI.hideCatPopup();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!els.taskModal.classList.contains("is-hidden")) closeTaskModal();
        if (!els.confirmModal.classList.contains("is-hidden")) closeConfirmModal();
        global.TaskUI.hideCatPopup();
      }
    });
  }

  function init() {
    cacheElements();
    global.TaskUI.applyTheme(global.TaskStorage.getTheme());
    bindEvents();

    const currentUser = global.TaskAuth.getCurrentUser();
    if (currentUser) {
      enterDashboard(currentUser);
    } else {
      enterAuth();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
