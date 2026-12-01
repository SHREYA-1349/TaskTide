import { apiRequest } from './http';

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/timetable`;

async function request(path, options) {
    return apiRequest(`${API_URL}${path}`, options);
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
