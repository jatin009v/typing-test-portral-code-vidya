import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useTypingTest } from '../hooks/useTypingTest';
import { useFirebase } from '../hooks/useFirebase';
import AntiCheat from './AntiCheat';
import Leaderboard from './Leaderboard';

const TypingTest = ({ participantId, sessionToken, userData }) => {
  const [sentence, setSentence] = useState('');
  const [userInput, setUserInput] = useState('');
  const [testStarted, setTestStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [testCompleted, setTestCompleted] = useState(false);
  
  const { metrics, updateMetrics, resetMetrics } = useTypingTest();
  const { 
    getAssignedSentence, 
    submitTypingResult, 
    listenToTestStart,
    leaderboard 
  } = useFirebase();
  const inputRef = useRef(null);

  useEffect(() => {
    // Load assigned sentence
    const loadSentence = async () => {
      const assignedSentence = await getAssignedSentence(participantId);
      setSentence(assignedSentence);
    };
    
    loadSentence();

    // Listen for test start
    const unsubscribe = listenToTestStart(() => {
      setTestStarted(true);
      setTimeLeft(60);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    });

    return unsubscribe;
  }, [participantId, getAssignedSentence, listenToTestStart]);

  useEffect(() => {
    if (!testStarted || timeLeft <= 0 || testCompleted) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          handleTestComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [testStarted, timeLeft, testCompleted]);

  const handleInputChange = useCallback((e) => {
    if (!testStarted || timeLeft <= 0 || testCompleted) return;
    
    const value = e.target.value;
    setUserInput(value);
    
    const newMetrics = calculateMetrics(sentence, value);
    updateMetrics(newMetrics);
  }, [testStarted, timeLeft, testCompleted, sentence, updateMetrics]);

  const calculateMetrics = (sentence, input) => {
    const words = input.trim().split(/\s+/).filter(word => word.length > 0);
    const timeInMinutes = (60 - timeLeft) / 60;
    const wpm = timeInMinutes > 0 ? words.length / timeInMinutes : 0;
    
    let mistakes = 0;
    const maxLength = Math.min(input.length, sentence.length);
    
    for (let i = 0; i < maxLength; i++) {
      if (input[i] !== sentence[i]) mistakes++;
    }
    
    // Add mistakes for extra characters
    if (input.length > sentence.length) {
      mistakes += (input.length - sentence.length);
    }
    
    const accuracy = input.length > 0 
      ? Math.max(0, ((input.length - mistakes) / input.length) * 100)
      : 100;
    
    return {
      wpm: Math.round(wpm * 100) / 100,
      accuracy: Math.round(accuracy * 100) / 100,
      charactersTyped: input.length,
      mistakes,
      timeElapsed: 60 - timeLeft
    };
  };

  const handleTestComplete = async () => {
    if (testCompleted) return;
    
    setTestCompleted(true);
    
    try {
      await submitTypingResult(participantId, sessionToken, {
        ...metrics,
        focusLossCount: window.focusLossCount || 0,
        completionTime: 60 - timeLeft
      });
    } catch (error) {
      console.error('Error submitting result:', error);
    }
  };

  const renderSentenceWithHighlights = () => {
    if (!sentence) return <div className="text-gray-400">Loading sentence...</div>;
    
    return sentence.split('').map((char, index) => {
      let className = 'text-gray-400';
      
      if (index < userInput.length) {
        className = userInput[index] === char 
          ? 'text-green-500' 
          : 'text-red-500 bg-red-100';
      }
      
      return (
        <span key={index} className={className}>
          {char}
        </span>
      );
    });
  };

  const getTimerColor = () => {
    if (timeLeft > 20) return 'text-green-400';
    if (timeLeft > 10) return 'text-yellow-400';
    return 'text-red-400 animate-pulse';
  };

  return (
    <div className="min-h-screen gradient-bg py-8">
      <AntiCheat onFocusLoss={() => {
        window.focusLossCount = (window.focusLossCount || 0) + 1;
      }} />
      
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-white mb-4 neon-text">
            TYPING CHAMPIONSHIP
          </h1>
          <div className="glass-effect rounded-lg p-4 inline-block">
            <p className="text-white text-xl">
              Time Left: <span className={`font-mono text-3xl ${getTimerColor()}`}>{timeLeft}s</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Metrics & Typing Area */}
          <div className="lg:col-span-2">
            {/* Metrics Dashboard */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <MetricCard label="WPM" value={metrics.wpm} color="bg-green-500" />
              <MetricCard label="Accuracy" value={`${metrics.accuracy}%`} color="bg-blue-500" />
              <MetricCard label="Characters" value={metrics.charactersTyped} color="bg-purple-500" />
              <MetricCard label="Mistakes" value={metrics.mistakes} color="bg-red-500" />
            </div>

            {/* Typing Area */}
            <div className="glass-effect rounded-2xl p-8 mb-8">
              <div className="bg-gray-900 rounded-lg p-6 mb-6">
                <p className="text-2xl font-mono leading-relaxed min-h-[120px]">
                  {renderSentenceWithHighlights()}
                </p>
              </div>
              
              <textarea
                ref={inputRef}
                value={userInput}
                onChange={handleInputChange}
                disabled={!testStarted || timeLeft <= 0 || testCompleted}
                placeholder={testStarted ? "Start typing here..." : "Waiting for test to start..."}
                className="w-full h-32 p-4 text-xl font-mono bg-white rounded-lg border-2 border-blue-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-200 transition-all resize-none disabled:bg-gray-100 disabled:cursor-not-allowed"
                onCopy={(e) => e.preventDefault()}
                onPaste={(e) => e.preventDefault()}
                onContextMenu={(e) => e.preventDefault()}
              />
            </div>

            {/* Status Messages */}
            {!testStarted && timeLeft === 60 && (
              <div className="text-center">
                <div className="bg-yellow-500 text-white p-4 rounded-lg inline-block animate-pulse">
                  <p className="text-xl font-bold">🎯 Waiting for test to start...</p>
                  <p className="text-sm">Get ready! The test will begin when admin starts it.</p>
                </div>
              </div>
            )}

            {testCompleted && (
              <div className="text-center">
                <div className="bg-green-500 text-white p-4 rounded-lg inline-block">
                  <p className="text-xl font-bold">✅ Test Completed!</p>
                  <p className="text-sm">Your final score: {metrics.wpm} WPM with {metrics.accuracy}% accuracy</p>
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Leaderboard */}
          <div className="lg:col-span-1">
            <Leaderboard data={leaderboard} />
            
            {/* User Info */}
            <div className="glass-effect rounded-2xl p-6 mt-8">
              <h3 className="text-xl font-bold text-white mb-4">Your Information</h3>
              <div className="space-y-2 text-white/80">
                <p><strong>Name:</strong> {userData.name}</p>
                <p><strong>Roll No:</strong> {userData.rollNo}</p>
                <p><strong>College:</strong> {userData.college}</p>
                <p><strong>Status:</strong> {testCompleted ? 'Completed' : testStarted ? 'In Progress' : 'Waiting'}</p>
                {window.focusLossCount > 0 && (
                  <p className="text-red-300">
                    <strong>Focus Loss:</strong> {window.focusLossCount} time(s)
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const MetricCard = ({ label, value, color }) => (
  <div className="bg-white rounded-xl p-4 text-center shadow-lg transform hover:scale-105 transition-transform">
    <div className={`${color} w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-2`}>
      <span className="text-white font-bold text-lg">{value}</span>
    </div>
    <p className="text-gray-600 font-semibold">{label}</p>
  </div>
);

export default TypingTest;