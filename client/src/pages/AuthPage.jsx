import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiUrl } from "@/lib/api";

export default function AuthPage({ mode, onAuthenticate }) {
  const navigate = useNavigate();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);

  const handleLogin = async () => {
    try {
      setIsLoggingIn(true);
      setError(null);
      
      // Call the login endpoint
      const response = await fetch(apiUrl("/api/auth/login"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email: "test@test.com",
          password: "12345678",
        }),
      });

      if (!response.ok) {
        throw new Error(`Login failed: ${response.status}`);
      }

      const data = await response.json();
      setUser(data.user);
      setIsLoggingIn(false);
      onAuthenticate(user);
    } catch (err) {
      setError(err.message);
      console.error("Login error:", err);
    }
  };

  const handleLogout = () => {
    // Clear user state and navigate away
    setUser(null);
    navigate("/");
  };

  return (
    <div className="fixed inset-0 z-50">
      <div className="flex h-screen items-center justify-center bg-background px-4 text-foreground">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 shadow-xl shadow-black/20">
          <h2 className="mb-6 text-2xl font-bold text-foreground">Login</h2>
          
          {error && (
            <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}
          
          {isLoggingIn && (
            <p className="mb-4 text-sm text-muted-foreground">Signing in...</p>
          )}
          
          {user && (
            <div className="mb-6 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
              Welcome, {user.name}!
            </div>
          )}
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">Email</label>
              <input
                type="email"
                required
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-foreground shadow-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Enter your email"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">Password</label>
              <input
                type="password"
                required
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-foreground shadow-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Enter your password"
              />
            </div>
            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full rounded-md bg-primary px-4 py-2.5 font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoggingIn ? "Signing in..." : "Sign In"}
            </button>
          </form>
          
          <button
            onClick={handleLogout}
            className="w-full rounded-md bg-secondary px-4 py-2.5 font-medium text-secondary-foreground transition-colors hover:bg-secondary/80"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};
