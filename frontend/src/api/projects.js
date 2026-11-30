const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/projects`;

async function request(path = '', options) {
    let response;
    try {
        response = await fetch(`${API_URL}${path}`, options);
    } catch {
        throw new Error('Could not reach Task Tide. Check that the backend is running.');
    }

    if (!response.ok) {
        let message = `Request failed (${response.status}).`;
        try {
            const body = await response.json();
            message = body.message || Object.values(body.details || {}).join(' ') || body.error || message;
        } catch {
            // Keep the status-based message when the server response is not JSON.
        }
        throw new Error(message);
    }

    if (response.status === 204) return null;
    return response.json();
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
