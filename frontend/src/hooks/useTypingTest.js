import { useState, useCallback } from 'react';

export const useTypingTest = () => {
  const [metrics, setMetrics] = useState({
    wpm: 0,
    accuracy: 100,
    charactersTyped: 0,
    mistakes: 0,
    timeElapsed: 0
  });

  const updateMetrics = useCallback((newMetrics) => {
    setMetrics(newMetrics);
  }, []);

  const resetMetrics = useCallback(() => {
    setMetrics({
      wpm: 0,
      accuracy: 100,
      charactersTyped: 0,
      mistakes: 0,
      timeElapsed: 0
    });
  }, []);

  return {
    metrics,
    updateMetrics,
    resetMetrics
  };
};