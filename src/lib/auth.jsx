"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { pb } from "@/lib/pocketbase";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function checkUser() {
      if (pb.authStore.isValid) {
        try {
          await pb.collection("users").authRefresh();
        } catch {
          pb.authStore.clear();
        }
      }

      setUser(pb.authStore.record);
      setReady(true);
    }

    checkUser();

    const unsubscribe = pb.authStore.onChange((token, record) => {
      setUser(record);
    });

    return unsubscribe;
  }, []);

  async function login(email, password) {
    return await pb.collection("users").authWithPassword(email, password);
  }

  async function register(data) {
    await pb.collection("users").create(data);
    await login(data.email, data.password);
  }

  function logout() {
    pb.authStore.clear();
  }

  return (
    <AuthContext.Provider value={{ user, ready, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export function useRequireAuth(role) {
  const { user, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready) {
      if (!user) {
        router.replace("/logowanie");
      } else if (role && user.role !== role) {
        router.replace("/zgloszenia");
      }
    }
  }, [ready, user, role, router]);

  return {
    user,
    allowed: Boolean(ready && user && (!role || user.role === role))
  };
}

export function describeError(err, fallback) {
  const data = err?.response?.data;

  if (data && Object.keys(data).length > 0) {
    const field = Object.keys(data)[0];
    return field + ": " + data[field].message;
  }

  return fallback + " (błąd " + (err?.status ?? "?") + ")";
}