const STORAGE_KEY = "todo-items";

// --- State ---
let todos = load();
let currentFilter = "all";
let dragSrcIndex = null;

// --- DOM refs ---
const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const list = document.getElementById("todo-list");
const footer = document.getElementById("footer");
const remainingCount = document.getElementById("remaining-count");
const clearBtn = document.getElementById("clear-completed");
const filterBtns = document.querySelectorAll(".filter-btn");
const dateDisplay = document.getElementById("date-display");

// --- Init ---
dateDisplay.textContent = new Date().toLocaleDateString("ja-JP", {
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "long",
});

render();

// --- Events ---
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  todos.unshift({ id: Date.now(), text, completed: false });
  save();
  render();
  input.value = "";
  input.focus();
});

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    render();
  });
});

clearBtn.addEventListener("click", () => {
  todos = todos.filter((t) => !t.completed);
  save();
  render();
});

// --- Render ---
function render() {
  const visible = filtered();

  list.innerHTML = "";

  if (visible.length === 0) {
    const li = document.createElement("li");
    li.className = "empty-state";
    li.textContent =
      currentFilter === "completed"
        ? "完了済みのタスクはありません"
        : currentFilter === "active"
        ? "未完了のタスクはありません"
        : "タスクを追加してください";
    list.appendChild(li);
  } else {
    visible.forEach((todo, visibleIndex) => {
      list.appendChild(createItem(todo, visibleIndex));
    });
  }

  const activeCount = todos.filter((t) => !t.completed).length;
  remainingCount.textContent = `残り ${activeCount} 件`;
  const hasCompleted = todos.some((t) => t.completed);
  clearBtn.style.visibility = hasCompleted ? "visible" : "hidden";
  footer.style.display = todos.length === 0 ? "none" : "flex";
}

function filtered() {
  if (currentFilter === "active") return todos.filter((t) => !t.completed);
  if (currentFilter === "completed") return todos.filter((t) => t.completed);
  return todos;
}

function createItem(todo, visibleIndex) {
  const li = document.createElement("li");
  li.className = "todo-item" + (todo.completed ? " completed" : "");
  li.draggable = true;
  li.dataset.id = todo.id;

  // Checkbox
  const check = document.createElement("div");
  check.className = "todo-check";
  check.setAttribute("role", "checkbox");
  check.setAttribute("aria-checked", todo.completed);
  check.setAttribute("tabindex", "0");
  check.addEventListener("click", () => toggle(todo.id));
  check.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      toggle(todo.id);
    }
  });

  // Text
  const span = document.createElement("span");
  span.className = "todo-text";
  span.textContent = todo.text;

  // Delete
  const del = document.createElement("button");
  del.className = "btn-delete";
  del.innerHTML = "&#x2715;";
  del.setAttribute("aria-label", "削除");
  del.addEventListener("click", () => remove(todo.id));

  li.append(check, span, del);

  // Drag & Drop
  li.addEventListener("dragstart", (e) => {
    dragSrcIndex = visibleIndex;
    li.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
  });
  li.addEventListener("dragend", () => {
    li.classList.remove("dragging");
    document
      .querySelectorAll(".todo-item")
      .forEach((el) => el.classList.remove("drag-over"));
  });
  li.addEventListener("dragover", (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    document
      .querySelectorAll(".todo-item")
      .forEach((el) => el.classList.remove("drag-over"));
    li.classList.add("drag-over");
  });
  li.addEventListener("drop", (e) => {
    e.preventDefault();
    if (dragSrcIndex === null || dragSrcIndex === visibleIndex) return;
    const vis = filtered();
    const srcId = vis[dragSrcIndex].id;
    const dstId = vis[visibleIndex].id;
    const srcTodoIdx = todos.findIndex((t) => t.id === srcId);
    const dstTodoIdx = todos.findIndex((t) => t.id === dstId);
    const [moved] = todos.splice(srcTodoIdx, 1);
    todos.splice(dstTodoIdx, 0, moved);
    save();
    render();
  });

  return li;
}

// --- Actions ---
function toggle(id) {
  const todo = todos.find((t) => t.id === id);
  if (todo) todo.completed = !todo.completed;
  save();
  render();
}

function remove(id) {
  todos = todos.filter((t) => t.id !== id);
  save();
  render();
}

// --- Persistence ---
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}
