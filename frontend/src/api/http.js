const API_ORIGIN = import.meta.env.VITE_API_URL || 'http://localhost:8080';

let csrfToken = null;
let csrfRequest = null;

export async function getCsrfToken() {
    if (csrfToken) return csrfToken;

    if (!csrfRequest) {
        csrfRequest = fetch(`${API_ORIGIN}/api/auth/csrf`, {
            credentials: 'include'
        })
            .then(async (response) => {
                if (!response.ok) {
                    throw new Error('Could not prepare a secure request.');
                }

                const body = await response.json();
                csrfToken = body.token;

                return csrfToken;
            })
            .catch(() => {
                throw new Error('Could not reach Task Tide. Check that the backend is running.');
            })
            .finally(() => {
                csrfRequest = null;
            });
    }

    return csrfRequest;
}

export function clearCsrfToken() {
    csrfToken = null;
}

export async function apiRequest(url, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers = new Headers(options.headers || {});

    if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
        headers.set('X-XSRF-TOKEN', await getCsrfToken());
    }

    let response;

    try {
        response = await fetch(url, {
            ...options,
            method,
            headers,
            credentials: 'include'
        });
    } catch {
        throw new Error('Could not reach Task Tide. Check that the backend is running.');
    }

    if (response.status === 204) {
        if (url.endsWith('/api/auth/logout')) {
            clearCsrfToken();
        }

        return null;
    }

    if (!response.ok) {
        let message = `Request failed (${response.status}).`;

        try {
            const body = await response.json();

            message =
                body.message ||
                Object.values(body.details || {}).join(' ') ||
                body.error ||
                message;
        } catch {
            // Keep the status-based message for an empty or non-JSON response.
        }

        const failure = new Error(message);
        failure.status = response.status;

        throw failure;
    }

    if (url.endsWith('/api/auth/login')) {
        clearCsrfToken();
    }

    return response.json();
}
