import { apiRequest } from './http';

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/goals`;

async function request(path = '', options) {
    return apiRequest(`${API_URL}${path}`, options);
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
