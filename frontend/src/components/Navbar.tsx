import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { messagesAPI } from '../services/api';
import '../styles/Navbar.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (user) {
      messagesAPI.unreadCount()
        .then((res) => setUnread(res.data.count))
        .catch(() => {});
    }
  }, [user]);

  const handleLogout = (): void => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/dashboard">Darul Uloom Michigan</Link>
      </div>
      <div className="navbar-links">
        <Link to="/dashboard">Dashboard</Link>
        <Link to="/assignments">Assignments</Link>
        <Link to="/grades">Grades</Link>
        {user.role === 'admin' && <Link to="/admin">Admin</Link>}
        <span className="navbar-user">
          {user.first_name} {user.last_name}
          <span className="navbar-role">{user.role}</span>
        </span>
        {unread > 0 && <span className="navbar-badge">{unread}</span>}
        <button className="navbar-logout" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
};

export default Navbar;
