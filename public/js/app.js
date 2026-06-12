/**
 * ToDo App — Main Application Logic
 */
(function () {
  'use strict';

  // ======================
  // State
  // ======================
  let tasks = [];
  let categories = [];
  let currentFilters = {
    status: 'all',
    category: 'all',
    priority: 'all',
    search: '',
  };
  let editingTaskId = null;
  let deleteTaskId = null;

  // ======================
  // DOM Elements
  // ======================
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const elements = {
    taskList: $('#taskList'),
    emptyState: $('#emptyState'),
    headerDate: $('#headerDate'),
    searchInput: $('#searchInput'),
    filterPills: $$('.filter-pill'),
    filterCategory: $('#filterCategory'),
    filterPriority: $('#filterPriority'),
    fabAdd: $('#fabAdd'),
    // Stats
    statTotal: $('#statTotal'),
    statPending: $('#statPending'),
    statCompleted: $('#statCompleted'),
    statOverdue: $('#statOverdue'),
    // Modal
    modalOverlay: $('#modalOverlay'),
    taskModal: $('#taskModal'),
    modalTitle: $('#modalTitle'),
    modalClose: $('#modalClose'),
    taskForm: $('#taskForm'),
    taskId: $('#taskId'),
    taskTitle: $('#taskTitle'),
    taskDescription: $('#taskDescription'),
    taskDueDate: $('#taskDueDate'),
    taskNotifyBefore: $('#taskNotifyBefore'),
    taskCategory: $('#taskCategory'),
    taskPriority: $('#taskPriority'),
    taskNotifyEmail: $('#taskNotifyEmail'),
    taskNotifyPush: $('#taskNotifyPush'),
    btnCancel: $('#btnCancel'),
    btnSaveText: $('#btnSaveText'),
    // Delete Modal
    deleteModalOverlay: $('#deleteModalOverlay'),
    deleteTaskName: $('#deleteTaskName'),
    btnDeleteCancel: $('#btnDeleteCancel'),
    btnDeleteConfirm: $('#btnDeleteConfirm'),
    // Theme
    btnThemeToggle: $('#btnThemeToggle'),
    // Notifications
    btnNotificationToggle: $('#btnNotificationToggle'),
    notificationDot: $('#notificationDot'),
    // Toast
    toastContainer: $('#toastContainer'),
    // Sushi Battle
    btnSushiToggle: $('#btnSushiToggle'),
    sushiModalOverlay: $('#sushiModalOverlay'),
    sushiModalClose: $('#sushiModalClose'),
    sushiBattleContainer: $('#sushiBattleContainer'),
    btnResetSushi: $('#btnResetSushi'),
  };

  let sushiPollInterval = null;

  // ======================
  // Initialize
  // ======================
  async function init() {
    updateHeaderDate();
    loadTheme();
    bindEvents();
    await loadCategories();
    await loadTasks();
    initPushNotifications();

    // Refresh every 30s
    setInterval(loadTasks, 30000);
  }

  // ======================
  // Header Date
  // ======================
  function updateHeaderDate() {
    const now = new Date();
    const options = { weekday: 'long', day: 'numeric', month: 'long' };
    const formatted = now.toLocaleDateString('pt-BR', options);
    elements.headerDate.textContent = formatted.charAt(0).toUpperCase() + formatted.slice(1);
  }

  // ======================
  // Theme
  // ======================
  function loadTheme() {
    const saved = localStorage.getItem('todo-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
    updateThemeIcon(saved);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('todo-theme', next);
    updateThemeIcon(next);
  }

  function updateThemeIcon(theme) {
    const icon = $('#themeIcon');
    if (theme === 'light') {
      icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    } else {
      icon.innerHTML = `
        <circle cx="12" cy="12" r="5"/>
        <line x1="12" y1="1" x2="12" y2="3"/>
        <line x1="12" y1="21" x2="12" y2="23"/>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
        <line x1="1" y1="12" x2="3" y2="12"/>
        <line x1="21" y1="12" x2="23" y2="12"/>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
      `;
    }
  }

  // ======================
  // Categories
  // ======================
  async function loadCategories() {
    try {
      const result = await API.getCategories();
      categories = result.data;
      populateCategorySelects();
    } catch (error) {
      console.error('Erro ao carregar categorias:', error);
    }
  }

  function populateCategorySelects() {
    // Filter select
    const filterOpts = '<option value="all">📁 Categoria</option>' +
      categories.map(c => `<option value="${c.name}">${c.icon} ${c.name}</option>`).join('');
    elements.filterCategory.innerHTML = filterOpts;

    // Form select
    const formOpts = categories.map(c =>
      `<option value="${c.name}">${c.icon} ${c.name}</option>`
    ).join('');
    elements.taskCategory.innerHTML = formOpts;
  }

  // ======================
  // Tasks
  // ======================
  async function loadTasks() {
    try {
      const result = await API.getTasks(currentFilters);
      tasks = result.data;
      renderTasks();
      updateStats();
    } catch (error) {
      console.error('Erro ao carregar tarefas:', error);
      showToast('Erro ao carregar tarefas', 'error');
    }
  }

  function renderTasks() {
    if (tasks.length === 0) {
      elements.taskList.innerHTML = '';
      elements.emptyState.style.display = 'block';
      return;
    }

    elements.emptyState.style.display = 'none';

    elements.taskList.innerHTML = tasks.map((task, index) => {
      const isCompleted = task.is_completed === 1;
      const isOverdue = !isCompleted && task.due_date && new Date(task.due_date) < new Date();
      const category = categories.find(c => c.name === task.category);

      return `
        <div class="task-card ${isCompleted ? 'completed' : ''}"
             data-priority="${task.priority}"
             data-id="${task.id}"
             style="animation-delay: ${index * 0.05}s">
          <div class="task-checkbox ${isCompleted ? 'checked' : ''}"
               onclick="event.stopPropagation(); window.TodoApp.toggleComplete(${task.id})"
               role="checkbox"
               aria-checked="${isCompleted}"
               tabindex="0">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <div class="task-content" onclick="window.TodoApp.editTask(${task.id})">
            <div class="task-title">${escapeHtml(task.title)}</div>
            ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
            <div class="task-meta">
              ${task.due_date ? `
                <span class="task-meta-item ${isOverdue ? 'overdue' : ''}">
                  ${isOverdue ? '⚠️' : '📅'} ${formatDate(task.due_date)}
                </span>
              ` : ''}
              <span class="task-category-badge" style="border-left: 2px solid ${category ? category.color : '#6c5ce7'}">
                ${category ? category.icon : '📋'} ${task.category}
              </span>
              <span class="task-priority-badge" data-priority="${task.priority}" title="Prioridade ${task.priority}"></span>
              ${task.notify_email ? '<span class="task-meta-item" title="Notificação por e-mail">✉️</span>' : ''}
              ${task.notify_push ? '<span class="task-meta-item" title="Notificação push">🔔</span>' : ''}
            </div>
          </div>
          <div class="task-actions">
            <button class="task-action-btn" onclick="event.stopPropagation(); window.TodoApp.editTask(${task.id})" title="Editar">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
            </button>
            <button class="task-action-btn task-action-btn--delete" onclick="event.stopPropagation(); window.TodoApp.confirmDelete(${task.id}, '${escapeHtml(task.title).replace(/'/g, "\\'")}')" title="Excluir">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  function updateStats() {
    const all = tasks;
    const pending = all.filter(t => !t.is_completed);
    const completed = all.filter(t => t.is_completed === 1);
    const overdue = all.filter(t => !t.is_completed && t.due_date && new Date(t.due_date) < new Date());

    animateNumber(elements.statTotal, all.length);
    animateNumber(elements.statPending, pending.length);
    animateNumber(elements.statCompleted, completed.length);
    animateNumber(elements.statOverdue, overdue.length);
  }

  function animateNumber(el, target) {
    const current = parseInt(el.textContent) || 0;
    if (current === target) return;

    const diff = target - current;
    const steps = Math.min(Math.abs(diff), 20);
    const stepSize = diff / steps;
    let step = 0;

    const interval = setInterval(() => {
      step++;
      if (step >= steps) {
        el.textContent = target;
        clearInterval(interval);
      } else {
        el.textContent = Math.round(current + stepSize * step);
      }
    }, 30);
  }

  // ======================
  // Modal
  // ======================
  function openModal(task = null) {
    editingTaskId = task ? task.id : null;
    elements.modalTitle.textContent = task ? 'Editar Tarefa' : 'Nova Tarefa';
    elements.btnSaveText.textContent = task ? 'Salvar Alterações' : 'Criar Tarefa';

    if (task) {
      elements.taskId.value = task.id;
      elements.taskTitle.value = task.title;
      elements.taskDescription.value = task.description || '';
      elements.taskDueDate.value = task.due_date ? formatDateForInput(task.due_date) : '';
      elements.taskNotifyBefore.value = task.notify_before_minutes;
      elements.taskCategory.value = task.category;
      elements.taskPriority.value = task.priority;
      elements.taskNotifyEmail.checked = !!task.notify_email;
      elements.taskNotifyPush.checked = !!task.notify_push;
    } else {
      elements.taskForm.reset();
      elements.taskId.value = '';
      elements.taskNotifyEmail.checked = true;
      elements.taskNotifyPush.checked = true;
      // Set default datetime to next hour
      const now = new Date();
      now.setHours(now.getHours() + 1, 0, 0, 0);
      elements.taskDueDate.value = formatDateForInput(now.toISOString());
    }

    elements.modalOverlay.classList.add('active');
    setTimeout(() => elements.taskTitle.focus(), 200);
  }

  function closeModal() {
    elements.modalOverlay.classList.remove('active');
    editingTaskId = null;
  }

  async function handleFormSubmit(e) {
    e.preventDefault();

    const taskData = {
      title: elements.taskTitle.value.trim(),
      description: elements.taskDescription.value.trim(),
      due_date: elements.taskDueDate.value || null,
      notify_before_minutes: parseInt(elements.taskNotifyBefore.value),
      category: elements.taskCategory.value,
      priority: elements.taskPriority.value,
      notify_email: elements.taskNotifyEmail.checked,
      notify_push: elements.taskNotifyPush.checked,
    };

    if (!taskData.title) {
      showToast('Digite um título para a tarefa', 'warning');
      elements.taskTitle.focus();
      return;
    }

    try {
      if (editingTaskId) {
        await API.updateTask(editingTaskId, taskData);
        showToast('Tarefa atualizada! ✏️', 'success');
      } else {
        await API.createTask(taskData);
        showToast('Tarefa criada! 🎉', 'success');
      }
      closeModal();
      await loadTasks();
    } catch (error) {
      showToast(`Erro: ${error.message}`, 'error');
    }
  }

  // ======================
  // Task Actions
  // ======================
  async function toggleComplete(id) {
    try {
      const result = await API.toggleComplete(id);
      const task = result.data;
      const msg = task.is_completed ? 'Tarefa concluída! ✅' : 'Tarefa reaberta';
      showToast(msg, 'success');
      await loadTasks();
    } catch (error) {
      showToast(`Erro: ${error.message}`, 'error');
    }
  }

  async function editTask(id) {
    try {
      const result = await API.getTask(id);
      openModal(result.data);
    } catch (error) {
      showToast(`Erro ao carregar tarefa: ${error.message}`, 'error');
    }
  }

  function confirmDelete(id, title) {
    deleteTaskId = id;
    elements.deleteTaskName.textContent = title;
    elements.deleteModalOverlay.classList.add('active');
  }

  async function handleDelete() {
    if (!deleteTaskId) return;
    try {
      await API.deleteTask(deleteTaskId);
      showToast('Tarefa excluída! 🗑️', 'success');
      elements.deleteModalOverlay.classList.remove('active');
      deleteTaskId = null;
      await loadTasks();
    } catch (error) {
      showToast(`Erro: ${error.message}`, 'error');
    }
  }

  // ======================
  // Filters
  // ======================
  function setStatusFilter(status) {
    currentFilters.status = status;
    elements.filterPills.forEach(pill => {
      pill.classList.toggle('active', pill.dataset.filter === status);
    });
    loadTasks();
  }

  let searchTimeout;
  function handleSearch(e) {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      currentFilters.search = e.target.value;
      loadTasks();
    }, 300);
  }

  // ======================
  // Push Notifications
  // ======================
  async function initPushNotifications() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      console.log('Push notifications não suportadas neste navegador');
      return;
    }

    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('Service Worker registrado:', registration.scope);

      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        elements.notificationDot.style.display = 'block';
      }
    } catch (error) {
      console.error('Erro ao registrar Service Worker:', error);
    }
  }

  async function togglePushNotifications() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      showToast('Notificações push não suportadas neste navegador', 'warning');
      return;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        // Unsubscribe
        await subscription.unsubscribe();
        elements.notificationDot.style.display = 'none';
        showToast('Notificações push desativadas', 'warning');
      } else {
        // Subscribe
        const vapidResult = await API.getVapidKey();
        const vapidKey = vapidResult.data.publicKey;

        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });

        await API.subscribePush(subscription);
        elements.notificationDot.style.display = 'block';
        showToast('Notificações push ativadas! 🔔', 'success');

        // Send test notification
        setTimeout(async () => {
          try {
            await API.testNotification();
          } catch (e) {
            // Ignore test notification errors
          }
        }, 1000);
      }
    } catch (error) {
      console.error('Erro com push notifications:', error);
      if (error.name === 'NotAllowedError') {
        showToast('Permissão de notificação negada. Ative nas configurações do navegador.', 'error');
      } else {
        showToast('Erro ao configurar notificações push', 'error');
      }
    }
  }

  // ======================
  // Sushi Battle
  // ======================
  function openSushiModal() {
    elements.sushiModalOverlay.classList.add('active');
    loadSushiCounters();
    // Start polling every 3 seconds
    if (!sushiPollInterval) {
      sushiPollInterval = setInterval(loadSushiCounters, 3000);
    }
  }

  function closeSushiModal() {
    elements.sushiModalOverlay.classList.remove('active');
    if (sushiPollInterval) {
      clearInterval(sushiPollInterval);
      sushiPollInterval = null;
    }
  }

  async function loadSushiCounters() {
    try {
      const result = await API.getSushiCounters();
      renderSushiCounters(result.data);
    } catch (error) {
      console.error('Erro ao carregar contadores de sushi:', error);
    }
  }

  function renderSushiCounters(counters) {
    if (!counters || counters.length !== 2) return;

    const p1 = counters[0];
    const p2 = counters[1];

    const p1Winning = p1.count > p2.count;
    const p2Winning = p2.count > p1.count;

    elements.sushiBattleContainer.innerHTML = `
      <div class="sushi-player-card ${p1Winning ? 'winning' : ''}">
        ${p1Winning ? '<div class="crown-icon">👑</div>' : ''}
        <div class="sushi-player-name">${escapeHtml(p1.name)}</div>
        <div class="sushi-score-container">
          <div class="sushi-score">${p1.count}</div>
          <div class="sushi-controls">
            <button class="btn-sushi-action btn-sushi-add" onclick="window.TodoApp.incrementSushi(${p1.id})">+</button>
            <button class="btn-sushi-action btn-sushi-remove" onclick="window.TodoApp.decrementSushi(${p1.id})">-</button>
          </div>
        </div>
      </div>

      <div class="sushi-player-card ${p2Winning ? 'winning' : ''}">
        ${p2Winning ? '<div class="crown-icon">👑</div>' : ''}
        <div class="sushi-player-name">${escapeHtml(p2.name)}</div>
        <div class="sushi-score-container">
          <div class="sushi-score">${p2.count}</div>
          <div class="sushi-controls">
            <button class="btn-sushi-action btn-sushi-add" onclick="window.TodoApp.incrementSushi(${p2.id})">+</button>
            <button class="btn-sushi-action btn-sushi-remove" onclick="window.TodoApp.decrementSushi(${p2.id})">-</button>
          </div>
        </div>
      </div>
    `;
  }

  async function incrementSushi(id) {
    try {
      const result = await API.incrementSushi(id);
      renderSushiCounters(result.data);
    } catch (e) {
      showToast('Erro ao atualizar sushi', 'error');
    }
  }

  async function decrementSushi(id) {
    try {
      const result = await API.decrementSushi(id);
      renderSushiCounters(result.data);
    } catch (e) {
      showToast('Erro ao atualizar sushi', 'error');
    }
  }

  async function resetSushi() {
    if (!confirm('Tem certeza que deseja zerar os contadores de Sushi?')) return;
    try {
      const result = await API.resetSushi();
      renderSushiCounters(result.data);
      showToast('Contadores zerados! Comecem!', 'success');
    } catch (e) {
      showToast('Erro ao zerar sushi', 'error');
    }
  }

  // ======================
  // Utility Functions
  // ======================
  function formatDate(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = date - now;
    const oneDay = 86400000;

    const time = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    if (diff < 0) {
      const daysAgo = Math.abs(Math.floor(diff / oneDay));
      if (daysAgo === 0) return `Hoje, ${time}`;
      if (daysAgo === 1) return `Ontem, ${time}`;
      return `${daysAgo} dias atrás`;
    }

    const daysUntil = Math.floor(diff / oneDay);
    if (daysUntil === 0) return `Hoje, ${time}`;
    if (daysUntil === 1) return `Amanhã, ${time}`;
    if (daysUntil < 7) {
      const weekday = date.toLocaleDateString('pt-BR', { weekday: 'long' });
      return `${weekday}, ${time}`;
    }

    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function formatDateForInput(dateStr) {
    const date = new Date(dateStr);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${d}T${h}:${min}`;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    return Uint8Array.from([...rawData].map(char => char.charCodeAt(0)));
  }

  // ======================
  // Toast Notifications
  // ======================
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;

    const icons = { success: '✅', error: '❌', warning: '⚠️' };
    toast.innerHTML = `<span>${icons[type] || ''}</span><span>${message}</span>`;

    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'toastOut 0.3s ease forwards';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // ======================
  // Event Binding
  // ======================
  function bindEvents() {
    // FAB
    elements.fabAdd.addEventListener('click', () => openModal());

    // Modal
    elements.modalClose.addEventListener('click', closeModal);
    elements.btnCancel.addEventListener('click', closeModal);
    elements.taskForm.addEventListener('submit', handleFormSubmit);
    elements.modalOverlay.addEventListener('click', (e) => {
      if (e.target === elements.modalOverlay) closeModal();
    });

    // Delete modal
    elements.btnDeleteCancel.addEventListener('click', () => {
      elements.deleteModalOverlay.classList.remove('active');
      deleteTaskId = null;
    });
    elements.btnDeleteConfirm.addEventListener('click', handleDelete);
    elements.deleteModalOverlay.addEventListener('click', (e) => {
      if (e.target === elements.deleteModalOverlay) {
        elements.deleteModalOverlay.classList.remove('active');
        deleteTaskId = null;
      }
    });

    // Filters
    elements.filterPills.forEach(pill => {
      pill.addEventListener('click', () => setStatusFilter(pill.dataset.filter));
    });

    elements.searchInput.addEventListener('input', handleSearch);

    elements.filterCategory.addEventListener('change', (e) => {
      currentFilters.category = e.target.value;
      loadTasks();
    });

    elements.filterPriority.addEventListener('change', (e) => {
      currentFilters.priority = e.target.value;
      loadTasks();
    });

    // Theme
    elements.btnThemeToggle.addEventListener('click', toggleTheme);

    // Notifications
    elements.btnNotificationToggle.addEventListener('click', togglePushNotifications);

    // Sushi Battle
    if (elements.btnSushiToggle) {
      elements.btnSushiToggle.addEventListener('click', openSushiModal);
    }
    if (elements.sushiModalClose) {
      elements.sushiModalClose.addEventListener('click', closeSushiModal);
    }
    if (elements.sushiModalOverlay) {
      elements.sushiModalOverlay.addEventListener('click', (e) => {
        if (e.target === elements.sushiModalOverlay) closeSushiModal();
      });
    }
    if (elements.btnResetSushi) {
      elements.btnResetSushi.addEventListener('click', resetSushi);
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal();
        elements.deleteModalOverlay.classList.remove('active');
      }
      if (e.key === 'n' && !e.ctrlKey && !e.metaKey && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        openModal();
      }
    });
  }

  // ======================
  // Expose to window
  // ======================
  window.TodoApp = {
    toggleComplete,
    editTask,
    confirmDelete,
    incrementSushi,
    decrementSushi,
  };

  // ======================
  // Start!
  // ======================
  document.addEventListener('DOMContentLoaded', init);
})();
