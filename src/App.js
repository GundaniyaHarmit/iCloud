import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Auth from './Auth';
import Dashboard from './Dashboard';
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';
import Navbar from './components/Navbar';
import ChatBox from './components/ChatBox';

function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState(localStorage.getItem('dashboardTheme') || 'linear-gradient(135deg, #1d976c 0%, #93f9b9 100%)');
  const location = useLocation();

  const isAdminPath = location.pathname.startsWith('/admin');

  useEffect(() => {
    document.body.style.background = theme;
    document.body.style.backgroundAttachment = 'fixed';
    localStorage.setItem('dashboardTheme', theme);
  }, [theme]);


  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const updateUser = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  return (
    <>
      {user && !isAdminPath && <Navbar user={user} onLogout={logout} theme={theme} setTheme={setTheme} />}
      <div className="App">
        <Routes>
          <Route
            path="/login"
            element={!user ? <Auth mode="login" onLogin={login} /> : <Navigate to="/" />} />
          <Route
            path="/recover"
            element={!user ? <Auth mode="recover" onLogin={login} /> : <Navigate to="/" />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin-dashboard" element={<AdminDashboard />} />
          <Route
            path="/register"
            element={!user ? <Auth mode="register" onLogin={login} /> : <Navigate to="/" />} />
          <Route
            path="/chat"
            element={user ? <div className="container mt-2" style={{ height: 'calc(100vh - 80px)' }}><ChatBox currentUser={user} /></div> : <Navigate to="/login" />} />
          <Route
            path="/"
            element={user ? <Dashboard user={user} onLogout={logout} onUpdate={updateUser} theme={theme} setTheme={setTheme} /> : <Navigate to="/login" />} />
        </Routes>
      </div>
    </>
  );
}

export default App;
