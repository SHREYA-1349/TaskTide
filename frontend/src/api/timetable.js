const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/timetable`;

async function request(path, options) {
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
            // Keep the status-based message if the server did not return JSON.
        }
        throw new Error(message);
    }
    if (response.status === 204) return null;
    return response.json();
}

export function getTimetable(date) {
    return request(`?date=${encodeURIComponent(date)}`);
}

export function generateTimetable(date) {
    return request(`/generate?date=${encodeURIComponent(date)}`, { method: 'POST' });
}

export function getTimetableSettings() {
    return request('/settings');
}

export function saveTimetableSettings(settings) {
    return request('/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
    });
}

export function addTimetableCommitment(commitment) {
    return request('/commitments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(commitment),
    });
}

export function deleteTimetableCommitment(id) {
    return request(`/commitments/${id}`, { method: 'DELETE' });
}

export function moveTimetableTask(id, times) {
    return request(`/entries/${id}/time`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(times),
    });
}
