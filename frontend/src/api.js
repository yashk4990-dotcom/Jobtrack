
const API_BASE_URL = 'http://localhost:8080/api';

// Common function to send requests to Spring Boot backend
async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,

        // Maintains login session using JSESSIONID cookie
        credentials: 'include',

        headers: {
            'Content-Type': 'application/json',
            ...options.headers
        }
    });

    // Handle JSON response and empty responses
    const data = await response.json().catch(() => ({}));

    // Handle errors
    if (!response.ok) {
        const message = data.message || response.statusText || 'Something went wrong';
        throw new Error(`Request failed (${response.status}): ${message}`);
    }

    return data;
}

// Authentication APIs
export const authAPI = {
    register: (user) =>
        apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify(user)
        }),

    login: (credentials) =>
        apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        }),

    me: () =>
        apiRequest('/auth/me'),

    logout: () =>
        apiRequest('/auth/logout', {
            method: 'POST'
        })
};

// Job Application APIs
export const applicationAPI = {
    getAll: () =>
        apiRequest('/applications'),

    add: (application) =>
        apiRequest('/applications', {
            method: 'POST',
            body: JSON.stringify(application)
        }),

    update: (id, application) =>
        apiRequest(`/applications/${id}`, {
            method: 'PUT',
            body: JSON.stringify(application)
        }),

    delete: (id) =>
        apiRequest(`/applications/${id}`, {
            method: 'DELETE'
        })
};
