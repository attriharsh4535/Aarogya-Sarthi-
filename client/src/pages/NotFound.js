import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NotFound() {
  const { user } = useAuth();
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: '#F1F5F9', padding: 24,
    }}>
      <div style={{ textAlign: 'center', maxWidth: 440 }}>
        <div style={{ fontSize: '5rem', lineHeight: 1, marginBottom: 16 }}>🏥</div>
        <h1 style={{
          fontSize: '5rem', fontWeight: 800, color: '#E2E8F0',
          lineHeight: 1, marginBottom: 8, letterSpacing: '-4px',
        }}>404</h1>
        <h2 style={{ color: '#1B3A6B', fontSize: '1.4rem', fontWeight: 700, marginBottom: 10 }}>
          Page not found
        </h2>
        <p style={{ color: '#6B7280', lineHeight: 1.65, marginBottom: 32 }}>
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link
            to={user ? '/dashboard' : '/'}
            style={{
              padding: '10px 24px', background: '#1B3A6B', color: 'white',
              borderRadius: 8, textDecoration: 'none', fontWeight: 600, fontSize: '0.95rem',
            }}
          >
            {user ? '← Back to Dashboard' : '← Go Home'}
          </Link>
          {user && (
            <Link
              to="/diagnose"
              style={{
                padding: '10px 24px', background: 'white', color: '#2563EB',
                borderRadius: 8, textDecoration: 'none', fontWeight: 600,
                border: '1.5px solid #2563EB', fontSize: '0.95rem',
              }}
            >
              Start Diagnosis
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
