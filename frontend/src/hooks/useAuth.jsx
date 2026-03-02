import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (token) {
            try {
                // Decode JWT payload
                const payload = JSON.parse(atob(token.split('.')[1]));
                setUser({ id: payload.id, name: payload.name, email: payload.email, role: payload.role });
            } catch {
                logout();
            }
        }
        setLoading(false);
    }, [token]);

    const login = (tokenStr) => {
        localStorage.setItem('token', tokenStr);
        setToken(tokenStr);
    };

    const logout = () => {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
