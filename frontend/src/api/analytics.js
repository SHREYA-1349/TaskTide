import { apiRequest } from './http';

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/analytics`;

export function getAnalyticsSummary(from, to) {
    const params = new URLSearchParams({ from, to });
    return apiRequest(`${API_URL}/summary?${params.toString()}`);
}
