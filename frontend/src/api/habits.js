import { apiRequest } from './http';

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/habits`;

async function request(path = '', options) {
    return apiRequest(`${API_URL}${path}`, options);
}

const jsonOptions = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export const getHabits = () => request();
export const createHabit = (habit) => request('', jsonOptions('POST', habit));
export const updateHabit = (id, habit) => request(`/${id}`, jsonOptions('PUT', habit));
export const deleteHabit = (id) => request(`/${id}`, { method: 'DELETE' });
export const getHabitCompletions = (habitId) => request(`/${habitId}/completions`);
export const createHabitCompletion = (habitId, completion) => request(`/${habitId}/completions`, jsonOptions('POST', completion));
export const deleteHabitCompletion = (habitId, completionId) => request(`/${habitId}/completions/${completionId}`, { method: 'DELETE' });
