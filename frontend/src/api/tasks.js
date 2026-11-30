const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/tasks`;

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

export function deleteTask(id) {
    return request(`/${id}`, { method: 'DELETE' });
}
