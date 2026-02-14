/**
 * ErrorBoundary Test Component
 * Only available in development mode
 * Helps test error recovery and session handling
 */

import React, { useState } from 'react';

interface Props {
  enabled?: boolean;
}

const ErrorBoundaryTest: React.FC<Props> = ({ enabled = process.env.NODE_ENV === 'development' }) => {
  const [shouldThrow, setShouldThrow] = useState(false);

  if (!enabled) {
    return null;
  }

  if (shouldThrow) {
    throw new Error('Test error: This is a simulated error to test ErrorBoundary and session recovery');
  }

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      background: '#f56565',
      color: 'white',
      padding: '12px 20px',
      borderRadius: '8px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
      zIndex: 9999,
      fontSize: '14px',
      fontWeight: '600',
    }}>
      <button
        onClick={() => setShouldThrow(true)}
        style={{
          background: 'white',
          color: '#f56565',
          border: 'none',
          padding: '8px 16px',
          borderRadius: '6px',
          cursor: 'pointer',
          fontSize: '13px',
          fontWeight: '600',
        }}
      >
        🧪 Test Error Boundary
      </button>
    </div>
  );
};

export default ErrorBoundaryTest;
