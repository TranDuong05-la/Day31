const API_URL = "http://localhost:3000/tasks";

let todoTasks = [];
let currentFilter = "active";
let currentSearch = "";
let editingTaskId = null;

// ==================== DOM Elements ====================

const taskList = document.querySelector(".task-grid");
const searchInput = document.querySelector(".search-input");
const addTaskModal = document.getElementById("addTaskModal");
const addBtn = document.querySelector(".add-btn");
const closeModalBtn = document.querySelector(".modal-close");
const cancelBtn = document.querySelector(".btn-secondary");
const createTaskBtn = document.querySelector(".btn-primary");
const tabButtons = document.querySelectorAll(".tab-button");
const formElement = document.querySelector(".todo-app-form");
const toastContainer = document.getElementById("toast");
const modalTitle = document.querySelector(".modal-title");

// ==================== Toast Notification ====================

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = "toast-message";
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3000);
}

// ==================== API Functions ====================

async function fetchTasks() {
  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error("Cannot load tasks");
    }

    todoTasks = await response.json();
    renderTasks();
  } catch (err) {
    console.error("Error fetching tasks:", err);
    showToast("Failed to load tasks", "error");
  }
}

async function createTask(task) {
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(task)
    });

    if (!response.ok) {
      throw new Error("Failed to create task");
    }

    showToast("Task created successfully!");
    await fetchTasks();
  } catch (err) {
    console.error("Error creating task:", err);
    showToast("Failed to create task", "error");
  }
}

async function deleteTask(id) {
  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: "DELETE"
    });

    if (!response.ok) {
      throw new Error("Failed to delete task");
    }

    showToast("Task deleted successfully!");
    await fetchTasks();
  } catch (err) {
    console.error("Error deleting task:", err);
    showToast("Failed to delete task", "error");
  }
}

async function updateTask(id, data) {
  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      throw new Error("Failed to update task");
    }

    showToast("Task updated successfully!");
    await fetchTasks();
  } catch (err) {
    console.error("Error updating task:", err);
    showToast("Failed to update task", "error");
  }
}

// ==================== Modal Management ====================

function openModal() {
  editingTaskId = null;
  modalTitle.textContent = "Add New Task";
  createTaskBtn.textContent = "Create Task";
  formElement.reset();
  addTaskModal.classList.add("show");
}

function openEditModal(taskId) {
  editingTaskId = taskId;
  const task = todoTasks.find(t => t.id === taskId);

  if (!task) return;

  modalTitle.textContent = "Edit Task";
  createTaskBtn.textContent = "Update Task";

  // Populate form with task data
  document.getElementById("taskTitle").value = task.title;
  document.getElementById("taskDescription").value = task.description || "";
  document.getElementById("taskCategory").value = task.category || "";
  document.getElementById("taskPriority").value = task.priority || "medium";
  document.getElementById("startTime").value = task.startTime || "";
  document.getElementById("endTime").value = task.endTime || "";
  document.getElementById("taskDate").value = task.dueDate || "";
  document.getElementById("taskColor").value = task.cardColor || "blue";

  addTaskModal.classList.add("show");
}

function closeModal() {
  addTaskModal.classList.remove("show");
  formElement.reset();
  editingTaskId = null;
}

addBtn.addEventListener("click", openModal);
closeModalBtn.addEventListener("click", closeModal);
cancelBtn.addEventListener("click", closeModal);

// Close modal when clicking outside
addTaskModal.addEventListener("click", (e) => {
  if (e.target === addTaskModal) {
    closeModal();
  }
});

// ==================== Create/Update Task ====================

createTaskBtn.addEventListener("click", handleCreateOrUpdateTask);

async function handleCreateOrUpdateTask() {
  const title = document.getElementById("taskTitle").value.trim();

  if (!title) {
    showToast("Task title is required", "error");
    return;
  }

  const startTime = document.getElementById("startTime").value;
  const endTime = document.getElementById("endTime").value;

  const taskData = {
    title,
    description: document.getElementById("taskDescription").value,
    category: document.getElementById("taskCategory").value,
    priority: document.getElementById("taskPriority").value,
    startTime: startTime,
    endTime: endTime,
    dueDate: document.getElementById("taskDate").value,
    cardColor: document.getElementById("taskColor").value
  };

  if (editingTaskId) {
    // Update existing task
    await updateTask(editingTaskId, taskData);
  } else {
    // Create new task
    taskData.isCompleted = false;
    taskData.createdAt = new Date().toISOString();
    await createTask(taskData);
  }

  closeModal();
}

// ==================== Search ====================

searchInput.addEventListener("input", function () {
  currentSearch = this.value.toLowerCase();
  renderTasks();
});

// ==================== Tab Filtering ====================

function updateTabUI() {
  tabButtons.forEach((btn) => {
    btn.classList.remove("active");
  });

  if (currentFilter === "active") {
    tabButtons[0].classList.add("active");
  } else if (currentFilter === "completed") {
    tabButtons[1].classList.add("active");
  }
}

tabButtons[0].addEventListener("click", () => {
  currentFilter = "active";
  updateTabUI();
  renderTasks();
});

tabButtons[1].addEventListener("click", () => {
  currentFilter = "completed";
  updateTabUI();
  renderTasks();
});

// ==================== Render Tasks ====================

function renderTasks() {
  let filteredTasks = [...todoTasks];

  // Filter by status
  if (currentFilter === "active") {
    filteredTasks = filteredTasks.filter(task => !task.isCompleted);
  } else if (currentFilter === "completed") {
    filteredTasks = filteredTasks.filter(task => task.isCompleted);
  }

  // Filter by search
  if (currentSearch) {
    filteredTasks = filteredTasks.filter(task =>
      task.title.toLowerCase().includes(currentSearch) ||
      task.description.toLowerCase().includes(currentSearch)
    );
  }

  // Render tasks
  taskList.innerHTML = "";

  if (filteredTasks.length === 0) {
    taskList.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 2rem; color: #9ca3af;">No tasks found</div>';
    return;
  }

  filteredTasks.forEach(task => {
    const timeDisplay = task.startTime && task.endTime 
      ? `${task.startTime} - ${task.endTime}`
      : task.startTime || task.endTime || "";

    const card = document.createElement("div");
    card.className = `task-card ${task.cardColor} ${
      task.isCompleted ? "completed" : ""
    }`;

    card.innerHTML = `
      <div class="task-header">
        <h3 class="task-title">${escapeHtml(task.title)}</h3>
        <button class="task-menu" data-id="${task.id}">
          <i class="fa-solid fa-ellipsis fa-icon"></i>
          <div class="dropdown-menu">
            <div class="dropdown-item edit-item" data-id="${task.id}">
              <i class="fa-solid fa-pen-to-square fa-icon"></i>
              Edit
            </div>
            <div class="dropdown-item complete-item" data-id="${task.id}">
              <i class="fa-solid fa-check fa-icon"></i>
              ${task.isCompleted ? "Mark as Active" : "Mark as Complete"}
            </div>
            <div class="dropdown-item delete-item" data-id="${task.id}">
              <i class="fa-solid fa-trash fa-icon"></i>
              Delete
            </div>
          </div>
        </button>
      </div>

      <p class="task-description">
        ${task.description ? escapeHtml(task.description) : ""}
      </p>

      ${timeDisplay ? `<div class="task-time">${timeDisplay}</div>` : ""}
    `;

    // Add event listeners
    const editBtn = card.querySelector(".edit-item");
    const completeBtn = card.querySelector(".complete-item");
    const deleteBtn = card.querySelector(".delete-item");
    const menuBtn = card.querySelector(".task-menu");

    // Toggle menu
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const dropdownMenu = menuBtn.querySelector(".dropdown-menu");
      
      // Close all other dropdowns
      document.querySelectorAll(".dropdown-menu.show").forEach(menu => {
        if (menu !== dropdownMenu) {
          menu.classList.remove("show");
        }
      });
      
      dropdownMenu.classList.toggle("show");
    });

    // Edit task
    editBtn.addEventListener("click", () => {
      openEditModal(task.id);
      const dropdownMenu = menuBtn.querySelector(".dropdown-menu");
      dropdownMenu.classList.remove("show");
    });

    // Mark complete/active
    completeBtn.addEventListener("click", () => {
      updateTask(task.id, {
        isCompleted: !task.isCompleted
      });
      const dropdownMenu = menuBtn.querySelector(".dropdown-menu");
      dropdownMenu.classList.remove("show");
    });

    // Delete task
    deleteBtn.addEventListener("click", () => {
      if (confirm("Are you sure you want to delete this task?")) {
        deleteTask(task.id);
      }
      const dropdownMenu = menuBtn.querySelector(".dropdown-menu");
      dropdownMenu.classList.remove("show");
    });

    taskList.appendChild(card);
  });

  // Close dropdown when clicking outside
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".task-menu")) {
      document.querySelectorAll(".dropdown-menu.show").forEach(menu => {
        menu.classList.remove("show");
      });
    }
  });
}

// ==================== Utility Functions ====================

function escapeHtml(text) {
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

// ==================== Initialize ====================

document.addEventListener("DOMContentLoaded", () => {
  fetchTasks();
  updateTabUI();
});
