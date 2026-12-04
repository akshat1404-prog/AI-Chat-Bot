"use client";

import { useState } from "react";
import { Bot, Loader2 } from "lucide-react";
import { api } from "@/services/api";
import { AuthResponse } from "@/types/chat";

interface AuthViewProps {
  onSuccess: (auth: AuthResponse) => void;
}

export function AuthView({ onSuccess }: AuthViewProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const auth =
        mode === "login"
          ? await api.login(email, password)
          : await api.register(name, email, password);
      onSuccess(auth);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div
        className="w-full max-w-md rounded-2xl p-8 shadow-xl border"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-color)",
        }}
      >
        <div className="flex items-center gap-3 mb-6">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Nova AI Chatbot</h1>
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              Spring Boot + MongoDB + Next.js
            </p>
          </div>
        </div>

        <div
          className="grid grid-cols-2 gap-1 p-1 rounded-lg mb-6"
          style={{ backgroundColor: "var(--bg-muted)" }}
        >
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`py-2 text-sm font-medium rounded-md transition ${
              mode === "login" ? "shadow-sm" : "opacity-70"
            }`}
            style={
              mode === "login"
                ? { backgroundColor: "var(--bg-surface)" }
                : undefined
            }
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`py-2 text-sm font-medium rounded-md transition ${
              mode === "register" ? "shadow-sm" : "opacity-70"
            }`}
            style={
              mode === "register"
                ? { backgroundColor: "var(--bg-surface)" }
                : undefined
            }
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-medium mb-1">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full px-3.5 py-2.5 rounded-lg border outline-none focus:ring-2 focus:ring-blue-500"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-color)",
                }}
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium mb-1">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg border outline-none focus:ring-2 focus:ring-blue-500"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-color)",
              }}
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-sm font-medium mb-1">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-lg border outline-none focus:ring-2 focus:ring-blue-500"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-color)",
              }}
            />
          </div>

          {error && (
            <p className="text-sm text-red-500 bg-red-500/10 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg font-medium text-white flex items-center justify-center gap-2 transition hover:opacity-90 disabled:opacity-50"
            style={{ backgroundColor: "var(--accent)" }}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === "login" ? "Sign In" : "Sign Up"}
          </button>
        </form>
      </div>
    </main>
  );
}
