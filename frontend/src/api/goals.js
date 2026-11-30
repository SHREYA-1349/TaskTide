const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/goals`;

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

export const getGoals = () => request();
export const createGoal = (goal) => request('', jsonOptions('POST', goal));
export const updateGoal = (id, goal) => request(`/${id}`, jsonOptions('PUT', goal));
export const deleteGoal = (id) => request(`/${id}`, { method: 'DELETE' });
export const getKeyResults = (goalId) => request(`/${goalId}/key-results`);
export const createKeyResult = (goalId, keyResult) => request(`/${goalId}/key-results`, jsonOptions('POST', keyResult));
export const updateKeyResult = (goalId, keyResultId, keyResult) => request(`/${goalId}/key-results/${keyResultId}`, jsonOptions('PUT', keyResult));
export const deleteKeyResult = (goalId, keyResultId) => request(`/${goalId}/key-results/${keyResultId}`, { method: 'DELETE' });
