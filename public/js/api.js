/**
 * API Wrapper — Comunicação com o Backend
 */
const API = {
  BASE_URL: '/api',

  async request(endpoint, options = {}) {
    try {
      const response = await fetch(`${this.BASE_URL}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `Erro ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error(`API Error [${endpoint}]:`, error);
      throw error;
    }
  },

  // Tasks
  async getTasks(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== 'all') params.set(key, value);
    });
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/tasks${query}`);
  },

  async getTask(id) {
    return this.request(`/tasks/${id}`);
  },

  async createTask(task) {
    return this.request('/tasks', {
      method: 'POST',
      body: JSON.stringify(task),
    });
  },

  async updateTask(id, task) {
    return this.request(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(task),
    });
  },

  async toggleComplete(id) {
    return this.request(`/tasks/${id}/complete`, {
      method: 'PATCH',
    });
  },

  async deleteTask(id) {
    return this.request(`/tasks/${id}`, {
      method: 'DELETE',
    });
  },

  async getCategories() {
    return this.request('/tasks/meta/categories');
  },

  // Notifications
  async getVapidKey() {
    return this.request('/notifications/vapid-key');
  },

  async subscribePush(subscription) {
    return this.request('/notifications/subscribe', {
      method: 'POST',
      body: JSON.stringify(subscription),
    });
  },

  async testNotification() {
    return this.request('/notifications/test', {
      method: 'POST',
    });
  },

  // Sushi Battle
  async getSushiCounters() {
    return this.request('/sushi');
  },

  async incrementSushi(id) {
    return this.request(`/sushi/${id}/increment`, { method: 'POST' });
  },

  async decrementSushi(id) {
    return this.request(`/sushi/${id}/decrement`, { method: 'POST' });
  },

  async resetSushi() {
    return this.request('/sushi/reset', { method: 'POST' });
  },
};
