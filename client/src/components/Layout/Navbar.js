import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location         = useLocation();
  const navigate         = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/'); };

  const baseLinks = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/diagnose',  label: 'Diagnose'  },
    { to: '/history',   label: 'History'   },
    { to: '/profile',   label: 'Profile'   },
  ];

  const doctorLink = { to: '/doctor', label: '🩺 Doctor Panel' };
  const navLinks = (user?.role === 'doctor' || user?.role === 'admin')
    ? [...baseLinks, doctorLink]
    : baseLinks;

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/dashboard" className="navbar-brand">
          <span className="brand-icon">🏥</span>
          <span className="brand-text">Arogya Sarthi</span>
        </Link>

        <ul className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          {navLinks.map(({ to, label }) => (
            <li key={to}>
              <Link
                to={to}
                className={`nav-link ${isActive(to) ? 'active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="navbar-right">
          <span className="nav-user">
            <span className="user-avatar">{user?.name?.[0]?.toUpperCase()}</span>
            <span className="user-name">{user?.name}</span>
            {user?.role === 'doctor' && <span className="role-tag">Doctor</span>}
          </span>
          <button className="btn btn-outline btn-sm" onClick={handleLogout}>Logout</button>
          <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>
            <span /><span /><span />
          </button>
        </div>
      </div>
    </nav>
  );
}
