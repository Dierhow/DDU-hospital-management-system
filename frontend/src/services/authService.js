
// Authentication service
// All authentication requests are handled by Laravel and PostgreSQL.

const API = import.meta.env.VITE_API_URL;

function getToken() {
    return localStorage.getItem("hospital_token");
}

// Reusable Laravel API request
async function request(method, path, body = null, authenticated = false) {
    if (!API) {
        throw new Error(
            "API URL is missing. Please configure VITE_API_URL in frontend/.env."
        );
    }

    const headers = {
        Accept: "application/json",
        "Content-Type": "application/json",
    };

    if (authenticated) {
        const token = getToken();

        if (!token) {
            throw new Error("Your session has expired. Please log in again.");
        }

        headers.Authorization = `Bearer ${token}`;
    }

    let response;

    try {
        response = await fetch(`${API}${path}`, {
            method,
            headers,
            ...(body ? { body: JSON.stringify(body) } : {}),
        });
    } catch {
        throw new Error(
            "Cannot connect to Laravel. Make sure your Laravel server is running."
        );
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const error = new Error(
            data.message || "Something went wrong. Please try again."
        );

        error.fields = Object.fromEntries(
            Object.entries(data.errors ?? {}).map(([field, messages]) => [
                field,
                messages[0],
            ])
        );

        throw error;
    }

    return data;
}

// Public authentication functions
export const authService = {

    // Staff login
    async login(username, password) {
        const data = await request("POST", "/login", {
            username,
            password,
        });

        if (!data.token || !data.user) {
            throw new Error("Invalid login response from Laravel.");
        }

        localStorage.setItem("hospital_token", data.token);

        return {
            ...data.user,
            token: data.token,
        };
    },

    // Get the currently authenticated staff member
    async getCurrentUser() {
        return request("GET", "/user", null, true);
    },

    // Logout
    async logout() {
        try {
            return await request("POST", "/logout", null, true);
        } finally {
            localStorage.removeItem("hospital_token");
        }
    },

    // Check whether the first administrator account can be registered
    async registrationOpen() {
        const data = await request("GET", "/registration-status");

        return data.open;
    },

    // Register the first administrator account
    async registerAdmin(form) {
        return request("POST", "/register-admin", form);
    },
};
