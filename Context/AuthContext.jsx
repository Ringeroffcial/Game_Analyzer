import React, { createContext, useState, useEffect } from "react";
import { io } from "socket.io-client";

// Create context
export const AuthContext = createContext();

// Provider component
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // store user info
  const [token, setToken] = useState(null); // store JWT token
  const [loading, setLoading] = useState(true); // for initial loading
  const [socket, setSocket] = useState(null); // store socket connection
  const API_URL = "http://localhost:3000/api";
  const SOCKET_URL = "http://localhost:5000"; // your backend Socket.IO port

  // Load user from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem("authToken");
    const savedUser = localStorage.getItem("user");

    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }

    setLoading(false);
  }, []);

  // Initialize Socket.IO when user logs in
  useEffect(() => {
    if (user) {
      const newSocket = io(SOCKET_URL, {
        auth: { token }, // optional: if backend uses token
        transports: ["websocket", "polling"],
      });

      setSocket(newSocket);

      newSocket.on("connect", () => {
        console.log("Socket connected:", newSocket.id);
      });

      newSocket.on("disconnect", () => {
        console.log("Socket disconnected");
      });

      // Cleanup on unmount or logout
      return () => newSocket.disconnect();
    }
  }, [user, token]);

  // Login function
  const login = async (email, password) => {
    try {
      const res = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Login failed");
      }

      const data = await res.json(); // { user: {...}, token: "..." }

      setUser(data.user);
      setToken(data.token);

      localStorage.setItem("authToken", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      return { success: true };
    } catch (err) {
      console.error("Login error:", err.message);
      return { success: false, message: err.message };
    }
  };

  // Signup function
  const signup = async (name, email, password, role) => {
    try {
      const res = await fetch(`${API_URL}/createuser`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: name, email, password, role }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Signup failed");
      }

      setUser(data.user);
      setToken(data.token);

      localStorage.setItem("authToken", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      return { success: true };
    } catch (err) {
      console.error("Signup error:", err.message);
      return { success: false, message: err.message };
    }
  };

  // Logout function
  const logout = () => {
    if (socket) socket.disconnect(); // disconnect socket on logout
    setUser(null);
    setToken(null);
    setSocket(null);
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
  };

  return (
    <AuthContext.Provider
      value={{ user, token, login, signup, logout, loading, socket }}
    >
      {children}
    </AuthContext.Provider>
  );
};