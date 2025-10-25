import React, { useState } from 'react';
import { useFirebase } from '../hooks/useFirebase';

const LoginForm = ({ onLoginSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    rollNo: '',
    college: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { registerParticipant } = useFirebase();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = await registerParticipant(formData);
      
      if (result.participantId && result.sessionToken) {
        localStorage.setItem('participantId', result.participantId);
        localStorage.setItem('sessionToken', result.sessionToken);
        localStorage.setItem('userData', JSON.stringify(formData));
        
        onLoginSuccess(result);
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center p-4">
      <div className="glass-effect rounded-2xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2 neon-text">
            TYPING CHAMPIONSHIP
          </h1>
          <p className="text-white/80">TechFest 2024</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Full Name
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
              placeholder="Enter your full name"
            />
          </div>

          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Roll Number
            </label>
            <input
              type="text"
              name="rollNo"
              value={formData.rollNo}
              onChange={handleChange}
              required
              className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
              placeholder="Enter your college roll number"
            />
          </div>

          <div>
            <label className="block text-white text-sm font-medium mb-2">
              College Name
            </label>
            <input
              type="text"
              name="college"
              value={formData.college}
              onChange={handleChange}
              required
              className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
              placeholder="Enter your college name"
            />
          </div>

          {error && (
            <div className="bg-red-500/20 border border-red-500 text-white p-3 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 focus:ring-offset-gray-900 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Registering...' : 'Register & Join Test'}
          </button>
        </form>

        <div className="mt-6 text-center text-white/60 text-sm">
          <p>✓ One attempt per roll number</p>
          <p>✓ 60 seconds typing test</p>
          <p>✓ Live leaderboard updates</p>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;