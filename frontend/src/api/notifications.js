import { apiRequest } from './http';

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/notifications`;

export function getNotifications() {
    return apiRequest(API_URL);
}

export function markNotificationRead(notificationId) {
    return apiRequest(`${API_URL}/${notificationId}/read`, { method: 'PATCH' });
}

export function markAllNotificationsRead() {
    return apiRequest(`${API_URL}/read-all`, { method: 'POST' });
}
