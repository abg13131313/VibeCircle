// Professional Color Palette - Indigo, Gray, Black, White Only
export const colors = {
  // Primary Colors - Indigo Shades
  primary: '#6366F1',          // Indigo 500
  primaryLight: '#818CF8',     // Indigo 400
  primaryDark: '#4F46E5',      // Indigo 600
  primaryLighter: '#A5B4FC',   // Indigo 300
  
  // Gray Shades
  gray: '#6B7280',             // Gray 500
  grayLight: '#9CA3AF',        // Gray 400
  grayLighter: '#D1D5DB',      // Gray 300
  grayDark: '#4B5563',         // Gray 600
  grayDarker: '#374151',       // Gray 700
  
  // Neutral Colors
  black: '#000000',            // Pure Black
  white: '#FFFFFF',            // Pure White
  
  // Background Colors
  bgWhite: '#FFFFFF',          // White
  bgLight: '#F9FAFB',          // Gray 50
  bgLighter: '#F3F4F6',        // Gray 100
  bgGray: '#E5E7EB',           // Gray 200
  bgDark: '#1F2937',           // Gray 800
  bgBlack: '#111827',          // Gray 900
  
  // Border Colors
  border: '#E5E7EB',           // Gray 200
  borderLight: '#F3F4F6',      // Gray 100
  borderDark: '#D1D5DB',       // Gray 300
  
  // Text Colors
  textPrimary: '#111827',      // Gray 900 (almost black)
  textSecondary: '#6B7280',    // Gray 500
  textMuted: '#9CA3AF',        // Gray 400
  textWhite: '#FFFFFF',        // White
  textIndigo: '#6366F1',       // Indigo 500
  
  // Status Colors (using indigo and gray only)
  statusDraft: '#9CA3AF',      // Gray 400
  statusInProgress: '#6366F1', // Indigo 500
  statusCompleted: '#4B5563',  // Gray 600
  statusArchived: '#9CA3AF',   // Gray 400
  
  // Phase Colors (using indigo shades only)
  phasePlanning: '#818CF8',    // Indigo 400
  phaseExecution: '#6366F1',   // Indigo 500
  phaseReview: '#4F46E5',      // Indigo 600
  phasePaused: '#9CA3AF',      // Gray 400
  phaseCompleted: '#4B5563',   // Gray 600

  // Success Color
  success: '#10B981',          // Emerald 500
};

// Helper functions
export const withOpacity = (color: string, opacity: number) => {
  // Convert hex to rgba
  const hex = color.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
};

export const getStatusColor = (status: string) => {
  switch (status) {
    case 'draft': return colors.statusDraft;
    case 'in_progress': return colors.statusInProgress;
    case 'completed': return colors.statusCompleted;
    case 'archived': return colors.statusArchived;
    default: return colors.gray;
  }
};

export const getPhaseColor = (phase: string) => {
  switch (phase) {
    case 'planning': return colors.phasePlanning;
    case 'execution': return colors.phaseExecution;
    case 'review': return colors.phaseReview;
    case 'paused': return colors.phasePaused;
    case 'completed': return colors.phaseCompleted;
    default: return colors.gray;
  }
};
