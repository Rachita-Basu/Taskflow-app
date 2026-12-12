/**
 * UI module: handles deadline calculations, priority sorting, filtering,
 * DOM rendering, modals, theme switching, and toast notifications.
 */
(function (global) {
  "use strict";

  const PRIORITY_WEIGHT = {
    high: 3,
    medium: 2,
    low: 1
  };

  const PRIORITY_LABEL = {
    high: "High Priority",
    medium: "Medium Priority",
    low: "Low Priority"
  };

  const STATUS_LABEL = {
    todo: "To Do",
    "in-progress": "In Progress",
    completed: "Completed"
  };

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function parseLocalDate(dateStr) {
    if (!dateStr || typeof dateStr !== "string") return null;
    const parts = dateStr.split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function formatDisplayDate(date) {
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  function getDeadlineInfo(deadlineStr, isCompleted) {
    const due = parseLocalDate(deadlineStr);
    if (!due) {
      return { state: "upcoming", label: "No deadline", badgeClass: "badge-deadline--upcoming", diffDays: 9999 };
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round((due.getTime() - today.getTime()) / 86400000);
    const formatted = formatDisplayDate(due);

    if (isCompleted) {
      return {
        state: "completed",
        label: `Due ${formatted}`,
        badgeClass: "badge-deadline--upcoming",
        diffDays
      };
    }

    if (diffDays < 0) {
      const overdueDays = Math.abs(diffDays);
      return {
        state: "overdue",
        label: `Overdue by ${overdueDays} ${overdueDays === 1 ? "day" : "days"} (${formatted})`,
        badgeClass: "badge-deadline--overdue",
        diffDays
      };
    }

    if (diffDays === 0) {
      return {
        state: "today",
        label: `Due today (${formatted})`,
        badgeClass: "badge-deadline--today",
        diffDays
      };
    }

    if (diffDays === 1) {
      return {
        state: "soon",
        label: `Due tomorrow (${formatted})`,
        badgeClass: "badge-deadline--soon",
        diffDays
      };
    }

    if (diffDays <= 3) {
      return {
        state: "soon",
        label: `Due in ${diffDays} days (${formatted})`,
        badgeClass: "badge-deadline--soon",
        diffDays
      };
    }

    return {
      state: "upcoming",
      label: `Due ${formatted}`,
      badgeClass: "badge-deadline--upcoming",
      diffDays
    };
  }

  function filterAndSortTasks(tasks, filters) {
    const query = (filters.search || "").trim().toLowerCase();

    const filtered = tasks.filter((task) => {
      const isCompleted = task.status === "completed";
      const deadlineInfo = getDeadlineInfo(task.deadline, isCompleted);

      if (filters.priority !== "all" && task.priority !== filters.priority) {
        return false;
      }

      if (filters.status === "active" && isCompleted) return false;
      if (filters.status === "completed" && !isCompleted) return false;
      if (filters.status === "overdue" && (isCompleted || deadlineInfo.state !== "overdue")) return false;
      if (filters.status === "today" && (isCompleted || deadlineInfo.state !== "today")) return false;
      if (filters.status === "upcoming" && (isCompleted || (deadlineInfo.state !== "soon" && deadlineInfo.state !== "upcoming"))) {
        return false;
      }

      if (query) {
        const haystack = `${task.title} ${task.description || ""} ${task.category || ""}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    return filtered.sort((a, b) => compareTasks(a, b, filters.sortBy));
  }

  function compareTasks(a, b, sortBy) {
    const aDone = a.status === "completed" ? 1 : 0;
    const bDone = b.status === "completed" ? 1 : 0;
    const aPriority = PRIORITY_WEIGHT[a.priority] || 0;
    const bPriority = PRIORITY_WEIGHT[b.priority] || 0;
    const aDate = parseLocalDate(a.deadline)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    const bDate = parseLocalDate(b.deadline)?.getTime() ?? Number.MAX_SAFE_INTEGER;

    switch (sortBy) {
      case "priority-desc":
        if (aDone !== bDone) return aDone - bDone;
        if (bPriority !== aPriority) return bPriority - aPriority;
        return aDate - bDate;

      case "priority-asc":
        if (aDone !== bDone) return aDone - bDone;
        if (aPriority !== bPriority) return aPriority - bPriority;
        return aDate - bDate;

      case "deadline-asc":
        if (aDone !== bDone) return aDone - bDone;
        if (aDate !== bDate) return aDate - bDate;
        return bPriority - aPriority;

      case "deadline-desc":
        if (aDone !== bDone) return aDone - bDone;
        if (bDate !== aDate) return bDate - aDate;
        return bPriority - aPriority;

      case "newest":
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  }

  function computeStats(tasks) {
    const total = tasks.length;
    let completed = 0;
    let urgent = 0;
    let overdue = 0;

    for (const task of tasks) {
      if (task.status === "completed") {
        completed += 1;
        continue;
      }
      const info = getDeadlineInfo(task.deadline, false);
      if (info.state === "overdue") {
        overdue += 1;
        urgent += 1;
      } else if (info.state === "today") {
        urgent += 1;
      }
    }

    const active = total - completed;
    const rate = total === 0 ? 0 : Math.round((completed / total) * 100);

    return { total, active, completed, urgent, overdue, rate };
  }

  function renderStats(tasks) {
    const stats = computeStats(tasks);
    document.getElementById("stat-total").textContent = String(stats.total);
    document.getElementById("stat-active").textContent = String(stats.active);
    document.getElementById("stat-urgent").textContent = String(stats.urgent);
    document.getElementById("stat-completed").textContent = String(stats.completed);
    document.getElementById("stat-progress-bar").style.width = `${stats.rate}%`;
    document.getElementById("stat-rate-note").textContent = `${stats.rate}% completion rate`;

    const urgentNote = document.getElementById("stat-urgent-note");
    if (stats.overdue > 0) {
      urgentNote.textContent = `${stats.overdue} overdue task${stats.overdue === 1 ? "" : "s"}`;
    } else {
      urgentNote.textContent = "Overdue or due today";
    }

    const clearBtn = document.getElementById("clear-completed-btn");
    clearBtn.classList.toggle("is-hidden", stats.completed === 0);

    const allDoneBanner = document.getElementById("all-done-banner");
    if (allDoneBanner) {
      allDoneBanner.classList.toggle("is-hidden", !(stats.total > 0 && stats.active === 0));
    }
  }

  function renderTaskList(visibleTasks, totalTasksCount) {
    const listEl = document.getElementById("task-list");
    const emptyEl = document.getElementById("empty-state");
    const countEl = document.getElementById("visible-count");
    const emptyTitle = document.getElementById("empty-title");
    const emptySubtitle = document.getElementById("empty-subtitle");

    countEl.textContent = `Showing ${visibleTasks.length} of ${totalTasksCount} task${totalTasksCount === 1 ? "" : "s"}`;

    if (visibleTasks.length === 0) {
      listEl.innerHTML = "";
      emptyEl.classList.remove("is-hidden");
      if (totalTasksCount === 0) {
        emptyTitle.textContent = "No tasks yet";
        emptySubtitle.textContent = "Create your first task to start tracking deadlines and priorities.";
      } else {
        emptyTitle.textContent = "No matching tasks";
        emptySubtitle.textContent = "Try clearing your search or changing the active filters.";
      }
      return;
    }

    emptyEl.classList.add("is-hidden");

    listEl.innerHTML = visibleTasks
      .map((task) => {
        const isCompleted = task.status === "completed";
        const deadline = getDeadlineInfo(task.deadline, isCompleted);
        const priorityClass = `task-card--${escapeHtml(task.priority)}`;
        const statusBadgeClass =
          task.status === "completed"
            ? "badge-status--done"
            : task.status === "in-progress"
              ? "badge-status--progress"
              : "badge-status";

        return `
          <li class="task-card ${priorityClass} ${isCompleted ? "is-completed" : ""}" data-task-id="${escapeHtml(task.id)}">
            <button
              class="task-check ${isCompleted ? "is-checked" : ""}"
              type="button"
              data-action="toggle"
              aria-label="${isCompleted ? "Mark task as active" : "Mark task as completed"}"
              title="${isCompleted ? "Mark incomplete" : "Mark complete"}"
            >
              ${
                isCompleted
                  ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>'
                  : ""
              }
            </button>

            <div class="task-body">
              <div class="task-top">
                <h3 class="task-title">${escapeHtml(task.title)}</h3>
              </div>
              ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ""}
              <div class="task-badges">
                <span class="badge badge-priority--${escapeHtml(task.priority)}">${PRIORITY_LABEL[task.priority] || "Medium"}</span>
                <span class="badge ${deadline.badgeClass}">${escapeHtml(deadline.label)}</span>
                <span class="badge ${statusBadgeClass}">${STATUS_LABEL[task.status] || "To Do"}</span>
                ${task.category ? `<span class="badge badge-category">${escapeHtml(task.category)}</span>` : ""}
              </div>
            </div>

            <div class="task-actions">
              <button class="icon-btn" type="button" data-action="edit" aria-label="Edit task" title="Edit task">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>
              <button class="icon-btn icon-btn--danger" type="button" data-action="delete" aria-label="Delete task" title="Delete task">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                  <path d="M10 11v6M14 11v6"></path>
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
                </svg>
              </button>
            </div>
          </li>
        `;
      })
      .join("");
  }

  function showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast ${type === "success" ? "toast--success" : type === "error" ? "toast--error" : ""}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3000);
  }

  let catPopupTimer = null;

  function showCatPopup() {
    const popup = document.getElementById("cat-celebrate-popup");
    if (!popup) return;
    popup.classList.remove("is-hidden");
    if (catPopupTimer) clearTimeout(catPopupTimer);
    catPopupTimer = setTimeout(() => {
      hideCatPopup();
    }, 4500);
  }

  function hideCatPopup() {
    const popup = document.getElementById("cat-celebrate-popup");
    if (!popup) return;
    popup.classList.add("is-hidden");
    if (catPopupTimer) {
      clearTimeout(catPopupTimer);
      catPopupTimer = null;
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
  }

  function getInitials(name) {
    const parts = String(name || "U").trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  global.TaskUI = {
    filterAndSortTasks,
    renderStats,
    renderTaskList,
    showToast,
    showCatPopup,
    hideCatPopup,
    applyTheme,
    getInitials
  };
})(window);
