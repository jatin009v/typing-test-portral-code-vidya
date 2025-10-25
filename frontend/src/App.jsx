import React, { useState, useEffect } from 'react';
import LoginForm from './components/LoginForm';
import TypingTest from './components/TypingTest';
import AdminDashboard from './components/AdminDashboard';
import './index.css';

function App() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    // Check if user is already logged in
    const participantId = localStorage.getItem('participantId');
    const sessionToken = localStorage.getItem('sessionToken');
    const userData = localStorage.getItem('userData');

    if (participantId && sessionToken && userData) {
      setUser({
        participantId,
        sessionToken,
        userData: JSON.parse(userData)
      });
    }

    // Check if admin (simple check for demo - in production use proper auth)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('admin') === 'true') {
      setIsAdmin(true);
    }
  }, []);

  const handleLoginSuccess = (result) => {
    const userData = JSON.parse(localStorage.getItem('userData'));
    setUser({
      participantId: result.participantId,
      sessionToken: result.sessionToken,
      userData
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('participantId');
    localStorage.removeItem('sessionToken');
    localStorage.removeItem('userData');
    setUser(null);
    setIsAdmin(false);
  };

  // Show Admin Dashboard
  if (isAdmin) {
    return (
      <div>
        <div className="bg-red-600 text-white p-2 text-center">
          <strong>ADMIN MODE</strong> - <button onClick={() => setIsAdmin(false)} className="underline">Switch to Participant View</button>
        </div>
        <AdminDashboard />
      </div>
    );
  }

  // Show Participant Interface
  return (
    <div className="App">
      {user ? (
        <div>
          {/* Header Bar */}
          <div className="bg-blue-600 text-white p-3">
            <div className="max-w-7xl mx-auto flex justify-between items-center">
              <div>
                <strong>TechFest Typing Test</strong> • {user.userData.name} • {user.userData.rollNo}
              </div>
              <button 
                onClick={handleLogout}
                className="bg-white/20 hover:bg-white/30 px-4 py-1 rounded text-sm transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
          
          <TypingTest 
            participantId={user.participantId}
            sessionToken={user.sessionToken}
            userData={user.userData}
          />
        </div>
      ) : (
        <LoginForm onLoginSuccess={handleLoginSuccess} />
      )}

      {/* Admin Access Link (hidden in production) */}
      <div className="fixed bottom-4 right-4">
        <button
          onClick={() => setIsAdmin(true)}
          className="bg-gray-800 text-white px-4 py-2 rounded-lg text-sm opacity-50 hover:opacity-100 transition-opacity"
        >
          Admin
        </button>
      </div>
    </div>
  );
}

export default App;