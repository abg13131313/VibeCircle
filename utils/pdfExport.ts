import html2pdf from 'html2pdf.js';

export const exportToPDF = (htmlContent: string, filename: string) => {
  const opt = {
    margin: 0.5,
    filename: filename,
    image: { type: 'jpeg' as const, quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' as const }
  };
  
  html2pdf().set(opt).from(htmlContent).save();
};

export const getPhaseFilename = (phase: string): string => {
  const timestamp = new Date().toISOString().split('T')[0];
  const phaseNames: Record<string, string> = {
    'phase1': 'Phase_1_Research',
    'phase2': 'Phase_2_Strategy',
    'phase3': 'Phase_3_Tactics',
    'execution': 'Execution_Plan'
  };
  return `${phaseNames[phase] || phase}-${timestamp}.pdf`;
};
