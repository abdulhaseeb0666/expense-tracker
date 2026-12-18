import { createContext, useEffect, useState } from "react";
import { getCurrentUser, loginUser, logoutUser } from "../services/authService";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {

        const loadUser = async () => {
            try {
                const token = localStorage.getItem("token");

                if (!token) {
                    setLoading(false);
                    return;
                }

                const data = await getCurrentUser();
                setUser(data.user);

            } catch (error) {
                localStorage.removeItem("token");
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        loadUser();

    }, []);

    const login = async (formData) => {
        return await loginUser(formData);
    };

    const logout = async () => {
        try {
            // Ask the backend to invalidate this session before clearing the client token.
            await logoutUser();
        } catch (error) {
            // Always clear the local authentication state, even if the API is unavailable.
            console.error(
                "Server-side logout failed. The local session will still be cleared:",
                error.response?.data?.message || error.message
            );
        } finally {
            localStorage.removeItem("token");
            setUser(null);
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                setUser,
                loading,
                login,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};
