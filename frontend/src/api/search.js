import { apiRequest } from './http';

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/search`;

export function searchWorkspace(query) {
    return apiRequest(`${API_URL}?q=${encodeURIComponent(query)}`);
}
