// Advanced Task Manager - plain JavaScript + Supabase REST API (PostgREST)

let config = null;        // loaded from config.json
let categories = [];      // cached list of categories
let editingTaskId = null; // id of the task being edited, or null when adding

// ---------- Helpers ----------

// Show a message in the status element. type: "info" | "success" | "error"
function showStatus(message, type = 'info') {
  const el = document.getElementById('status');
  el.textContent = message;
  el.className = 'status ' + type;
}

// Send a request to the Supabase REST API and return the parsed JSON.
// path example: "tasks?select=*,categories(name)"
async function api(path, options = {}) {
  const response = await fetch(`${config.supabaseUrl}/rest/v1/${path}`, {
    method: options.method || 'GET',
    headers: {
      apikey: config.supabasePublishableKey,
      'Content-Type': 'application/json',
      Prefer: 'return=representation' // return the created/updated rows
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`HTTP ${response.status}: ${text}`);
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

// ---------- Categories ----------

// GET /categories?select=*
async function loadCategories() {
  categories = await api('categories?select=*');
  categories.sort((a, b) => a.id - b.id);
  renderCategories();
}

function renderCategories() {
  const list = document.getElementById('category-list');
  const taskSelect = document.getElementById('task-category');
  const filterSelect = document.getElementById('filter-category');
  const selectedFilter = filterSelect.value;
  const selectedTask = taskSelect.value;

  list.innerHTML = '';
  taskSelect.innerHTML = '<option value="">No category</option>';
  filterSelect.innerHTML = '<option value="">All categories</option>';

  for (const category of categories) {
    const li = document.createElement('li');
    li.textContent = category.name;
    list.appendChild(li);

    taskSelect.appendChild(new Option(category.name, category.id));
    filterSelect.appendChild(new Option(category.name, category.id));
  }

  // keep the previous selections after re-rendering
  filterSelect.value = selectedFilter;
  taskSelect.value = selectedTask;
}

// POST /categories
async function addCategory(event) {
  event.preventDefault();
  const input = document.getElementById('category-name');
  const name = input.value.trim();
  if (!name) return;

  try {
    await api('categories', { method: 'POST', body: { name } });
    input.value = '';
    await loadCategories();
    showStatus(`Category "${name}" added.`, 'success');
  } catch (error) {
    showStatus('Could not add category. ' + error.message, 'error');
  }
}

// ---------- Tasks ----------

// GET /tasks?select=*,categories(name) plus optional filters:
//   &category_id=eq.X   and/or   &completed=eq.false
async function loadTasks() {
  const categoryId = document.getElementById('filter-category').value;
  const status = document.getElementById('filter-status').value;

  let path = `${config.tableName}?select=*,categories(name)`;
  if (categoryId) path += `&category_id=eq.${categoryId}`;
  if (status) path += `&completed=eq.${status}`;

  try {
    const tasks = await api(path);
    tasks.sort((a, b) => a.id - b.id);
    renderTasks(tasks);
    showStatus(`Loaded ${tasks.length} task(s).`, 'info');
  } catch (error) {
    showStatus('Could not load tasks. ' + error.message, 'error');
  }
}

function renderTasks(tasks) {
  const list = document.getElementById('task-list');
  list.innerHTML = '';

  if (tasks.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'No tasks found.';
    list.appendChild(li);
    return;
  }

  for (const task of tasks) {
    const li = document.createElement('li');
    if (task.completed) li.classList.add('done');

    // checkbox to toggle completed
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', () => toggleTask(task.id, checkbox.checked));

    // title, category name and description
    // textContent is used everywhere so user text is never run as HTML
    const info = document.createElement('div');
    info.className = 'task-info';

    const title = document.createElement('div');
    title.className = 'task-title';
    title.textContent = task.title;

    const category = document.createElement('span');
    category.className = 'task-category';
    // "categories" comes from the join: categories(name)
    category.textContent = task.categories ? task.categories.name : 'No category';
    title.appendChild(category);

    const description = document.createElement('div');
    description.className = 'task-description';
    description.textContent = task.description || '';

    info.append(title, description);

    // edit and delete buttons
    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const editButton = document.createElement('button');
    editButton.textContent = 'Edit';
    editButton.addEventListener('click', () => startEdit(task));

    const deleteButton = document.createElement('button');
    deleteButton.textContent = 'Delete';
    deleteButton.className = 'danger';
    deleteButton.addEventListener('click', () => deleteTask(task.id));

    actions.append(editButton, deleteButton);
    li.append(checkbox, info, actions);
    list.appendChild(li);
  }
}

// Create (POST /tasks) or update (PATCH /tasks?id=eq.X) depending on edit mode
async function saveTask(event) {
  event.preventDefault();
  const categoryValue = document.getElementById('task-category').value;
  const task = {
    title: document.getElementById('task-title').value.trim(),
    description: document.getElementById('task-description').value.trim(),
    category_id: categoryValue ? Number(categoryValue) : null
  };
  if (!task.title) {
    showStatus('Title is required.', 'error');
    return;
  }

  try {
    if (editingTaskId === null) {
      await api(config.tableName, { method: 'POST', body: task });
      showStatus('Task added.', 'success');
    } else {
      await api(`${config.tableName}?id=eq.${editingTaskId}`, { method: 'PATCH', body: task });
      showStatus('Task updated.', 'success');
    }
    resetForm();
    await loadTasks();
  } catch (error) {
    showStatus('Could not save task. ' + error.message, 'error');
  }
}

// PATCH /tasks?id=eq.X  { completed: true/false }
async function toggleTask(id, completed) {
  try {
    await api(`${config.tableName}?id=eq.${id}`, { method: 'PATCH', body: { completed } });
    showStatus(completed ? 'Task completed.' : 'Task marked as incomplete.', 'success');
    await loadTasks();
  } catch (error) {
    showStatus('Could not update task. ' + error.message, 'error');
  }
}

// DELETE /tasks?id=eq.X
async function deleteTask(id) {
  try {
    await api(`${config.tableName}?id=eq.${id}`, { method: 'DELETE' });
    if (editingTaskId === id) resetForm();
    showStatus('Task deleted.', 'success');
    await loadTasks();
  } catch (error) {
    showStatus('Could not delete task. ' + error.message, 'error');
  }
}

// Fill the form with an existing task and switch to edit mode
function startEdit(task) {
  editingTaskId = task.id;
  document.getElementById('task-title').value = task.title;
  document.getElementById('task-description').value = task.description || '';
  document.getElementById('task-category').value = task.category_id || '';
  document.getElementById('task-form-title').textContent = 'Edit task';
  document.getElementById('task-submit').textContent = 'Save changes';
  document.getElementById('task-cancel').hidden = false;
  document.getElementById('task-title').focus();
}

// Back to "add" mode
function resetForm() {
  editingTaskId = null;
  document.getElementById('task-form').reset();
  document.getElementById('task-form-title').textContent = 'Add task';
  document.getElementById('task-submit').textContent = 'Add task';
  document.getElementById('task-cancel').hidden = true;
}

// ---------- Start ----------

async function init() {
  try {
    showStatus('Loading...', 'info');
    config = await (await fetch('config.json')).json();

    const info = await (await fetch('info.json')).json();
    document.getElementById('footer').textContent =
      `${info.applicationName} v${info.version} | Student ID: ${info.studentId}`;

    document.getElementById('task-form').addEventListener('submit', saveTask);
    document.getElementById('task-cancel').addEventListener('click', resetForm);
    document.getElementById('category-form').addEventListener('submit', addCategory);
    document.getElementById('filter-category').addEventListener('change', loadTasks);
    document.getElementById('filter-status').addEventListener('change', loadTasks);

    await loadCategories();
    await loadTasks();
  } catch (error) {
    showStatus('Could not start the app. ' + error.message, 'error');
  }
}

init();
