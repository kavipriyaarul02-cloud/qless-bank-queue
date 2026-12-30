import React, { createContext, useCallback, useContext, useState } from 'react';
import { queueRepository } from '../data/mockRepository';
import type { AuthSession } from '../data/types';

interface AuthContextValue {
  session: AuthSession | null;
  loginCustomer: (identifier: string, password: string) => Promise<AuthSession>;
  registerCustomer: (input: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<AuthSession>;
  loginStaff: (identifier: string, password: string) => Promise<AuthSession>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(() => queueRepository.getSession());

  const loginCustomer = useCallback(async (identifier: string, password: string) => {
    const s = await queueRepository.loginCustomer(identifier, password);
    setSession(s);
    return s;
  }, []);

  const registerCustomer = useCallback(
    async (input: { name: string; email: string; phone: string; password: string }) => {
      const s = await queueRepository.registerCustomer(input);
      setSession(s);
      return s;
    },
    []
  );

  const loginStaff = useCallback(async (identifier: string, password: string) => {
    const s = await queueRepository.loginStaff(identifier, password);
    setSession(s);
    return s;
  }, []);

  const logout = useCallback(() => {
    queueRepository.logout();
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        loginCustomer,
        registerCustomer,
        loginStaff,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
