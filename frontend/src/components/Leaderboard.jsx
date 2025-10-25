import React from 'react';

const Leaderboard = ({ data }) => {
  const getRankColor = (rank) => {
    switch (rank) {
      case 1: return 'bg-yellow-400 text-yellow-900 shadow-lg';
      case 2: return 'bg-gray-300 text-gray-900 shadow-md';
      case 3: return 'bg-orange-300 text-orange-900 shadow-sm';
      default: return 'bg-white/10 text-white';
    }
  };

  const getRankIcon = (rank) => {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return rank;
    }
  };

  return (
    <div className="glass-effect rounded-2xl p-6">
      <h2 className="text-2xl font-bold text-white mb-4 text-center neon-text">
        🏆 LIVE LEADERBOARD
      </h2>
      
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {data.map((participant, index) => (
          <div
            key={`${participant.rollNo}-${index}`}
            className={`flex items-center justify-between p-4 rounded-lg transition-all duration-300 transform hover:scale-105 ${
              getRankColor(index + 1)
            }`}
          >
            <div className="flex items-center space-x-4">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-black/20 font-bold text-sm">
                {getRankIcon(index + 1)}
              </div>
              <div className="max-w-[120px]">
                <p className="font-bold text-sm truncate">{participant.name}</p>
                <p className="text-xs opacity-75 truncate">
                  {participant.rollNo}
                </p>
              </div>
            </div>
            
            <div className="text-right">
              <p className="font-bold text-lg">{participant.wpm} WPM</p>
              <p className="text-xs opacity-75">{participant.accuracy}% accuracy</p>
            </div>
          </div>
        ))}
        
        {data.length === 0 && (
          <div className="text-center py-8 text-white/60">
            <p className="text-xl mb-2">📊</p>
            <p className="text-lg">No results yet</p>
            <p className="text-sm">Leaderboard will update when participants complete the test</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Leaderboard;