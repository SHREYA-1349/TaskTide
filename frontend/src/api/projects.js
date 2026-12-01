import { apiRequest } from './http';

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/projects`;

async function request(path = '', options) {
    return apiRequest(`${API_URL}${path}`, options);
}

export function getProjects() {
    return request();
}

export function createProject(project) {
    return request('', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(project),
    });
}

export function updateProject(id, project) {
    return request(`/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(project),
    });
}

export function deleteProject(id) {
    return request(`/${id}`, { method: 'DELETE' });
}

export function linkTask(projectId, taskId) {
    return request(`/${projectId}/tasks/${taskId}`, { method: 'POST' });
}

export function unlinkTask(projectId, taskId) {
    return request(`/${projectId}/tasks/${taskId}`, { method: 'DELETE' });
}
