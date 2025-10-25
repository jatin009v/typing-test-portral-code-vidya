import React, { useEffect, useRef } from 'react';

const AntiCheat = ({ onFocusLoss }) => {
  const focusLossCount = useRef(0);
  const blurTime = useRef(null);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        focusLossCount.current++;
        blurTime.current = Date.now();
        onFocusLoss?.();
        
        // Show warning
        if (focusLossCount.current === 1) {
          alert('⚠️ Warning: Please do not switch tabs or minimize the window. Further violations may lead to disqualification.');
        }
        
        if (focusLossCount.current >= 3) {
          alert('❌ You have been disqualified for leaving the test window multiple times.');
          // Disable typing
          const textarea = document.querySelector('textarea');
          if (textarea) textarea.disabled = true;
        }
      } else if (blurTime.current) {
        const timeAway = Date.now() - blurTime.current;
        if (timeAway > 5000) {
          onFocusLoss?.();
        }
      }
    };

    const handleBlur = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        return;
      }
      handleVisibilityChange();
    };

    // Prevent right-click
    const handleContextMenu = (e) => {
      e.preventDefault();
      return false;
    };
    
    // Prevent copy/paste
    const handleCopyPaste = (e) => {
      e.preventDefault();
      return false;
    };

    // Prevent keyboard shortcuts
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && 
          (e.key === 'c' || e.key === 'v' || e.key === 'x' || e.key === 'a')) {
        e.preventDefault();
        return false;
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('blur', handleBlur, true);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);
    document.addEventListener('cut', handleCopyPaste);
    document.addEventListener('keydown', handleKeyDown);

    // Store in global for metrics
    window.focusLossCount = focusLossCount.current;

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('blur', handleBlur, true);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
      document.removeEventListener('cut', handleCopyPaste);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onFocusLoss]);

  return null;
};

export default AntiCheat;