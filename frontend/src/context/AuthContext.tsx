/**
 * Contexte React d'authentification globale.
 * Conserve l'utilisateur connecté et le token JWT dans localStorage, vérifie la session
 * au chargement (/api/auth/me) et expose login(), logout() et refreshUser().
 */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, AuthResponse } from '../types';
import { authApi } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (data: any) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('smartpfe_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('smartpfe_token');
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('smartpfe_token');
      if (savedToken) {
        try {
          const res = await authApi.getMe();
          setUser(res.data);
          localStorage.setItem('smartpfe_user', JSON.stringify(res.data));
        } catch (err) {
          console.error("Token invalid or expired", err);
          logout();
        }
      }
      setIsLoading(false);
    };
    initAuth();
  }, []);

  const login = async (credentials: any): Promise<User> => {
    const res = await authApi.login(credentials);
    const { access_token, user: loggedUser } = res.data;
    setToken(access_token);
    setUser(loggedUser);
    localStorage.setItem('smartpfe_token', access_token);
    localStorage.setItem('smartpfe_user', JSON.stringify(loggedUser));
    return loggedUser;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('smartpfe_token');
    localStorage.removeItem('smartpfe_user');
  };

  const refreshUser = async () => {
    try {
      const res = await authApi.getMe();
      setUser(res.data);
      localStorage.setItem('smartpfe_user', JSON.stringify(res.data));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, refreshUser, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
