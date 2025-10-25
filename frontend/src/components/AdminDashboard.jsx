import React, { useState, useEffect } from 'react';
import { useFirebase } from '../hooks/useFirebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';

const AdminDashboard = () => {
  const [participants, setParticipants] = useState([]);
  const [results, setResults] = useState([]);
  const [activeTab, setActiveTab] = useState('control');
  const { startTest, getAllResults } = useFirebase();

  useEffect(() => {
    // Real-time participants listener
    const unsubscribeParticipants = onSnapshot(
      collection(db, 'participants'),
      (snapshot) => {
        const participantsData = snapshot.docs.map(doc => doc.data());
        setParticipants(participantsData);
      }
    );

    // Real-time results listener
    const unsubscribeResults = onSnapshot(
      collection(db, 'results'),
      (snapshot) => {
        const resultsData = snapshot.docs.map(doc => doc.data());
        setResults(resultsData);
      }
    );

    return () => {
      unsubscribeParticipants();
      unsubscribeResults();
    };
  }, []);

  const handleStartTest = async () => {
    if (window.confirm('Are you sure you want to start the test? This cannot be undone and all registered participants will begin typing.')) {
      try {
        await startTest();
        alert('✅ Test started successfully! All participants can now begin typing.');
      } catch (error) {
        alert('❌ Error starting test: ' + error.message);
      }
    }
  };

  const exportToCSV = () => {
    if (results.length === 0) {
      alert('No results to export');
      return;
    }

    const headers = ['Rank', 'Name', 'Roll No', 'College', 'WPM', 'Accuracy', 'Characters', 'Mistakes', 'Time(s)', 'Focus Loss'];
    const csvData = results
      .sort((a, b) => b.wpm - a.wpm)
      .map((result, index) => [
        index + 1,
        result.participantName,
        result.participantRollNo,
        result.participantCollege,
        result.wpm,
        result.accuracy + '%',
        result.charactersTyped,
        result.mistakes,
        result.completionTime,
        result.focusLossCount || 0
      ]);

    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `typing-test-results-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getStats = () => {
    if (results.length === 0) return null;

    const totalWPM = results.reduce((sum, result) => sum + result.wpm, 0);
    const totalAccuracy = results.reduce((sum, result) => sum + result.accuracy, 0);
    const highestWPM = Math.max(...results.map(r => r.wpm));
    
    return {
      totalParticipants: participants.length,
      completedTests: results.length,
      averageWPM: (totalWPM / results.length).toFixed(1),
      averageAccuracy: (totalAccuracy / results.length).toFixed(1),
      highestWPM: highestWPM.toFixed(1)
    };
  };

  const stats = getStats();

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
        <p className="text-gray-600 mb-8">TechFest Typing Test Management</p>
        
        {/* Stats Overview */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            <div className="bg-white rounded-lg p-4 text-center shadow">
              <p className="text-2xl font-bold text-blue-600">{stats.totalParticipants}</p>
              <p className="text-sm text-gray-600">Registered</p>
            </div>
            <div className="bg-white rounded-lg p-4 text-center shadow">
              <p className="text-2xl font-bold text-green-600">{stats.completedTests}</p>
              <p className="text-sm text-gray-600">Completed</p>
            </div>
            <div className="bg-white rounded-lg p-4 text-center shadow">
              <p className="text-2xl font-bold text-purple-600">{stats.averageWPM}</p>
              <p className="text-sm text-gray-600">Avg WPM</p>
            </div>
            <div className="bg-white rounded-lg p-4 text-center shadow">
              <p className="text-2xl font-bold text-orange-600">{stats.averageAccuracy}%</p>
              <p className="text-sm text-gray-600">Avg Accuracy</p>
            </div>
            <div className="bg-white rounded-lg p-4 text-center shadow">
              <p className="text-2xl font-bold text-red-600">{stats.highestWPM}</p>
              <p className="text-sm text-gray-600">Best WPM</p>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="bg-white rounded-lg shadow-lg mb-8">
          <div className="flex border-b">
            <button
              onClick={() => setActiveTab('control')}
              className={`flex-1 py-4 px-6 text-center font-semibold ${
                activeTab === 'control' 
                  ? 'text-blue-600 border-b-2 border-blue-600' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              🎛️ Test Control
            </button>
            <button
              onClick={() => setActiveTab('participants')}
              className={`flex-1 py-4 px-6 text-center font-semibold ${
                activeTab === 'participants' 
                  ? 'text-blue-600 border-b-2 border-blue-600' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              👥 Participants ({participants.length})
            </button>
            <button
              onClick={() => setActiveTab('results')}
              className={`flex-1 py-4 px-6 text-center font-semibold ${
                activeTab === 'results' 
                  ? 'text-blue-600 border-b-2 border-blue-600' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              📊 Results ({results.length})
            </button>
          </div>

          <div className="p-6">
            {/* Control Tab */}
            {activeTab === 'control' && (
              <div className="space-y-6">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h3 className="font-semibold text-yellow-800 mb-2">⚠️ Important Instructions</h3>
                  <ul className="text-yellow-700 text-sm space-y-1">
                    <li>• Make sure all participants have registered before starting</li>
                    <li>• Once started, the test cannot be paused or restarted</li>
                    <li>• Participants have 60 seconds to complete the test</li>
                    <li>• Results are automatically saved and ranked by WPM</li>
                  </ul>
                </div>

                <div className="flex space-x-4">
                  <button
                    onClick={handleStartTest}
                    className="bg-green-500 hover:bg-green-600 text-white px-8 py-4 rounded-lg font-semibold text-lg transition-colors shadow-lg"
                  >
                    🚀 START TYPING TEST
                  </button>
                  <button
                    onClick={exportToCSV}
                    disabled={results.length === 0}
                    className="bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white px-8 py-4 rounded-lg font-semibold text-lg transition-colors shadow-lg disabled:cursor-not-allowed"
                  >
                    📥 EXPORT RESULTS (CSV)
                  </button>
                </div>
              </div>
            )}

            {/* Participants Tab */}
            {activeTab === 'participants' && (
              <div>
                <h3 className="text-xl font-semibold mb-4">Registered Participants</h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {participants.map(participant => (
                    <div key={participant.id} className="flex justify-between items-center p-3 bg-gray-50 rounded border">
                      <div>
                        <p className="font-semibold">{participant.name}</p>
                        <p className="text-sm text-gray-600">
                          {participant.rollNo} • {participant.college}
                        </p>
                      </div>
                      <span className={`px-3 py-1 rounded text-sm ${
                        participant.focusLossCount > 0 
                          ? 'bg-red-100 text-red-800 border border-red-300' 
                          : 'bg-green-100 text-green-800 border border-green-300'
                      }`}>
                        Focus Loss: {participant.focusLossCount || 0}
                      </span>
                    </div>
                  ))}
                  {participants.length === 0 && (
                    <p className="text-center text-gray-500 py-8">No participants registered yet</p>
                  )}
                </div>
              </div>
            )}

            {/* Results Tab */}
            {activeTab === 'results' && (
              <div>
                <h3 className="text-xl font-semibold mb-4">Test Results</h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {results
                    .sort((a, b) => b.wpm - a.wpm)
                    .map((result, index) => (
                      <div key={result.participantId} className="flex justify-between items-center p-3 bg-gray-50 rounded border">
                        <div className="flex items-center space-x-4">
                          <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center font-semibold">
                            {index + 1}
                          </div>
                          <div>
                            <p className="font-semibold">{result.participantName}</p>
                            <p className="text-sm text-gray-600">
                              {result.participantRollNo} • {result.participantCollege}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg text-green-600">{result.wpm} WPM</p>
                          <p className="text-sm text-gray-600">
                            {result.accuracy}% accuracy • {result.mistakes} mistakes
                          </p>
                        </div>
                      </div>
                    ))}
                  {results.length === 0 && (
                    <p className="text-center text-gray-500 py-8">No results yet. Test may not have started or completed.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;