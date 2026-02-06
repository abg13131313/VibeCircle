export interface SavedStrategy {
  timestamp: string;
  userInput: any;
  finalPlan: any;
  executionLayer: any;
  selectedTone: any;
  id: string;
}

const STORAGE_KEY = 'marketmind_strategies';

export const saveStrategyToLocal = (data: {
  userInput: any;
  finalPlan: any;
  executionLayer: any;
  selectedTone: any;
}): string => {
  try {
    const id = `strategy_${Date.now()}`;
    const saved: SavedStrategy = {
      id,
      timestamp: new Date().toISOString(),
      ...data
    };
    
    const existing = getAllStrategies();
    existing.push(saved);
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    console.log('✓ Strategy saved to local storage:', id);
    return id;
  } catch (error) {
    console.error('Failed to save strategy:', error);
    return '';
  }
};

export const getAllStrategies = (): SavedStrategy[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Failed to load strategies:', error);
    return [];
  }
};

export const getStrategyById = (id: string): SavedStrategy | null => {
  const all = getAllStrategies();
  return all.find(s => s.id === id) || null;
};

export const deleteStrategy = (id: string): void => {
  try {
    const all = getAllStrategies();
    const filtered = all.filter(s => s.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    console.log('✓ Strategy deleted:', id);
  } catch (error) {
    console.error('Failed to delete strategy:', error);
  }
};

export const exportToCSV = (days: any[]): void => {
  if (!days || days.length === 0) {
    alert('No content to export');
    return;
  }

  const headers = ['Day', 'Date', 'Platform', 'Content Type', 'Topic', 'Hook', 'Body', 'CTA', 'Hashtags', 'Notes'];
  const rows = days.map(day => [
    day.day_number || '',
    day.date || '',
    day.platform || '',
    day.content_type || '',
    day.topic || '',
    day.hook || '',
    day.body || '',
    day.cta || '',
    (day.hashtags || []).join(', '),
    day.notes || ''
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `Week_1_Content_Calendar_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  console.log('✓ CSV exported successfully');
};

export const downloadPackage = (executionLayer: any): void => {
  if (!executionLayer) {
    alert('No execution package available');
    return;
  }

  const packageData = {
    generated_at: new Date().toISOString(),
    daily_content: executionLayer.daily_content?.week_1_content_calendar || [],
    visual_concepts: executionLayer.visual_concepts?.instagram_visuals || [],
    execution_package: executionLayer.final_package?.execution_package || {}
  };

  const jsonContent = JSON.stringify(packageData, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `Execution_Package_${new Date().toISOString().split('T')[0]}.json`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  console.log('✓ Package downloaded successfully');
};
