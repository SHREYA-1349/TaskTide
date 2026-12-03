import { apiRequest } from './http';

const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/teams`;

export function getTeams() { return apiRequest(API_URL); }
export function getTeam(teamId) { return apiRequest(`${API_URL}/${teamId}`); }
export function createTeam(team) {
    return apiRequest(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(team),
    });
}
export function updateTeam(teamId, team) {
    return apiRequest(`${API_URL}/${teamId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(team),
    });
}
export function deleteTeam(teamId) { return apiRequest(`${API_URL}/${teamId}`, { method: 'DELETE' }); }
export function addTeamMember(teamId, email) {
    return apiRequest(`${API_URL}/${teamId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
    });
}
export function removeTeamMember(teamId, userId) {
    return apiRequest(`${API_URL}/${teamId}/members/${userId}`, { method: 'DELETE' });
}
export function getTeamWorkItems(teamId) { return apiRequest(`${API_URL}/${teamId}/work-items`); }
export function createTeamWorkItem(teamId, workItem) {
    return apiRequest(`${API_URL}/${teamId}/work-items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workItem),
    });
}
export function updateTeamWorkItem(teamId, workItemId, workItem) {
    return apiRequest(`${API_URL}/${teamId}/work-items/${workItemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workItem),
    });
}
export function updateTeamWorkItemStatus(teamId, workItemId, status) {
    return apiRequest(`${API_URL}/${teamId}/work-items/${workItemId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
    });
}
export function deleteTeamWorkItem(teamId, workItemId) {
    return apiRequest(`${API_URL}/${teamId}/work-items/${workItemId}`, { method: 'DELETE' });
}
export function shareTeamCapacity(teamId, weeklyCapacityMinutes) {
    return apiRequest(`${API_URL}/${teamId}/members/me/capacity`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weeklyCapacityMinutes }),
    });
}
export function clearTeamCapacity(teamId) {
    return apiRequest(`${API_URL}/${teamId}/members/me/capacity`, { method: 'DELETE' });
}
