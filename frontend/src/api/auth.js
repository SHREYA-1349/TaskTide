import { apiRequest, clearCsrfToken, getCsrfToken } from './http';

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/auth`;

export function prepareSession() { return getCsrfToken(); }
export function getCurrentUser() { return apiRequest(`${API_URL}/me`); }
export function updateCurrentUserProfile(profile) {
    return apiRequest(`${API_URL}/me/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
    });
}
export function changeCurrentUserPassword(passwordChange) {
    return apiRequest(`${API_URL}/me/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(passwordChange),
    });
}

export function signIn(credentials) {
    return apiRequest(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
    });
}

export function registerAccount(account) {
    return apiRequest(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(account),
    });
}

export async function signOut() {
    try {
        return await apiRequest(`${API_URL}/logout`, { method: 'POST' });
    } finally {
        clearCsrfToken();
    }
}
