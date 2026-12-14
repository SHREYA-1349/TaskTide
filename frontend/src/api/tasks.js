import { apiRequest } from './http';

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/tasks`;

async function request(path = '', options) {
    return apiRequest(`${API_URL}${path}`, options);
}

export function getTasks() {
    return request();
}

export function createTask(task) {
    return request('', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(task),
    });
}

export function updateTask(id, task) {
    return request(`/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(task),
    });
}

export function linkTaskToGoal(taskId, goalId) {
    return request(`/${taskId}/goal/${goalId}`, { method: 'PUT' });
}

export function unlinkTaskFromGoal(taskId) {
    return request(`/${taskId}/goal`, { method: 'DELETE' });
}

export function deleteTask(id) {
    return request(`/${id}`, { method: 'DELETE' });
}
