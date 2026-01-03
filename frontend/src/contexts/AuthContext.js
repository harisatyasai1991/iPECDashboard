import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { detectBrowserTimezone, getStoredTimezone, storeTimezone, isValidTimezone } from '@/lib/timezone';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const storedUser = localStorage.getItem('user');
    return storedUser ? JSON.parse(storedUser) : null;
  });
  const [token, setToken] = useState(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
    }
    return storedToken;
  });
  const [loading] = useState(false); // No async validation needed
  const [timezone, setTimezoneState] = useState(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      if (userData.timezone && isValidTimezone(userData.timezone)) {
        return userData.timezone;
      }
    }
    return getStoredTimezone();
  });

  const login = (tokenData, userData) => {
    setToken(tokenData);
    setUser(userData);
    localStorage.setItem('token', tokenData);
    localStorage.setItem('user', JSON.stringify(userData));
    axios.defaults.headers.common['Authorization'] = `Bearer ${tokenData}`;
    
    // Set timezone from user preference or detect from browser
    if (userData.timezone && isValidTimezone(userData.timezone)) {
      setTimezoneState(userData.timezone);
      storeTimezone(userData.timezone);
    } else {
      // Auto-detect and save for new users
      const detectedTz = detectBrowserTimezone();
      setTimezoneState(detectedTz);
      storeTimezone(detectedTz);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    delete axios.defaults.headers.common['Authorization'];
    // Reset to browser timezone on logout
    setTimezoneState(detectBrowserTimezone());
  };

  const setTimezone = (tz) => {
    if (isValidTimezone(tz)) {
      setTimezoneState(tz);
      storeTimezone(tz);
      // Update user object if logged in
      if (user) {
        const updatedUser = { ...user, timezone: tz };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
    }
  };

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    timezone,
    setTimezone,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
