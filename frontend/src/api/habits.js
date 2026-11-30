const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/habits`;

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

const jsonOptions = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export const getHabits = () => request();
export const createHabit = (habit) => request('', jsonOptions('POST', habit));
export const updateHabit = (id, habit) => request(`/${id}`, jsonOptions('PUT', habit));
export const deleteHabit = (id) => request(`/${id}`, { method: 'DELETE' });
export const getHabitCompletions = (habitId) => request(`/${habitId}/completions`);
export const createHabitCompletion = (habitId, completion) => request(`/${habitId}/completions`, jsonOptions('POST', completion));
export const deleteHabitCompletion = (habitId, completionId) => request(`/${habitId}/completions/${completionId}`, { method: 'DELETE' });
