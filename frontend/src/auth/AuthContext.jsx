import { useEffect, useState } from "react";
import { AuthContext } from "./authContext";

const API = import.meta.env.VITE_API_URL;

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // Check whether a user is already logged in.
    useEffect(() => {
        const checkSession = async () => {
            const token = localStorage.getItem("hospital_token");

            if (!token) {
                setIsLoading(false);
                return;
            }

            try {
                const response = await fetch(`${API}/user`, {
                    headers: {
                        Accept: "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                });

                if (!response.ok) {
                    throw new Error("Session expired");
                }

                const data = await response.json();
                setUser(data);
            } catch {
                localStorage.removeItem("hospital_token");
                setUser(null);
            } finally {
                setIsLoading(false);
            }
        };

        checkSession();
    }, []);

    // Staff login.
    // The login page calls  login({ username, password })  with ONE object,
    // so this function takes one object too.
    const login = async (credentials) => {
        // Always plain text. Usernames are saved in lowercase.
        const username = String(credentials?.username ?? "").trim().toLowerCase();
        const password = String(credentials?.password ?? "");

        let response;

        try {
            response = await fetch(`${API}/login`, {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ username, password }),
            });
        } catch {
            throw new Error("Cannot reach the server. Check that Laravel is running.");
        }

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            // Laravel validation errors look like { errors: { username: ["..."] } }
            const firstError = data.errors
                ? Object.values(data.errors)[0]?.[0]
                : null;

            throw new Error(
                firstError || data.message || "Invalid username or password."
            );
        }

        localStorage.setItem("hospital_token", data.token);
        setUser(data.user);

        return data.user;
    };

    // Staff logout.
    const logout = async () => {
        const token = localStorage.getItem("hospital_token");

        try {
            if (token) {
                await fetch(`${API}/logout`, {
                    method: "POST",
                    headers: {
                        Accept: "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                });
            }
        } finally {
            localStorage.removeItem("hospital_token");
            setUser(null);
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isLoading,
                login,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
