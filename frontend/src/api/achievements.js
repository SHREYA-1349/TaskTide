import { apiRequest } from './http';

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/achievements`;

export function getAchievementOverview() {
    return apiRequest(API_URL);
}
