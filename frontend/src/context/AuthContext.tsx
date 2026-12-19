import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export interface User {
  id: string;
  username: string;
}

interface StoredUser extends User {
  password: string;
}

const USERS_KEY = 'win95_cloud_users';
const SESSION_KEY = 'win95_cloud_session';

function loadUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUsers(users: StoredUser[]) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // ignore
  }
}

function loadSession(): User | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.id === 'string' && typeof parsed.username === 'string') {
      return { id: parsed.id, username: parsed.username };
    }
  } catch {
    // ignore
  }
  return null;
}

function saveSession(user: User | null) {
  try {
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore
  }
}

interface AuthContextValue {
  user: User | null;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const Ctx = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => loadSession());

  const login = useCallback(async (username: string, password: string) => {
    const uname = username.trim();
    if (!uname || !password) throw new Error('Заполните все поля');
    await new Promise((r) => setTimeout(r, 250)); // имитация сети
    const users = loadUsers();
    const found = users.find((u) => u.username.toLowerCase() === uname.toLowerCase());
    if (!found) throw new Error('Пользователь не найден');
    if (found.password !== password) throw new Error('Неверный пароль');
    const session: User = { id: found.id, username: found.username };
    saveSession(session);
    setUser(session);
  }, []);

  const register = useCallback(async (username: string, password: string) => {
    const uname = username.trim();
    if (!/^[a-zA-Z0-9_]{3,32}$/.test(uname)) {
      throw new Error('Имя: 3–32 символа, буквы/цифры/_');
    }
    if (password.length < 4) throw new Error('Пароль не короче 4 символов');
    await new Promise((r) => setTimeout(r, 250));
    const users = loadUsers();
    if (users.some((u) => u.username.toLowerCase() === uname.toLowerCase())) {
      throw new Error('Пользователь с таким именем уже существует');
    }
    const id = 'u_' + Math.random().toString(36).slice(2, 10);
    const newUser: StoredUser = { id, username: uname, password };
    saveUsers([...users, newUser]);
    const session: User = { id, username: uname };
    saveSession(session);
    setUser(session);
  }, []);

  const logout = useCallback(() => {
    saveSession(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, login, register, logout }),
    [user, login, register, logout]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
