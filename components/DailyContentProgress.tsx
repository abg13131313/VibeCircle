import React from 'react';

interface DailyContentProgressProps {
  currentDay: number;
  totalDays: number;
  completedDays: any[];
}

export const DailyContentProgress: React.FC<DailyContentProgressProps> = ({
  currentDay,
  totalDays,
  completedDays
}) => {
  const progress = (currentDay / totalDays) * 100;
  
  return (
    <div style={{ 
      maxWidth: '800px', 
      margin: '0 auto', 
      padding: '40px 20px',
      textAlign: 'center'
    }}>
      <h2 style={{ fontSize: '28px', fontWeight: '700', marginBottom: '30px', color: '#1F2937' }}>
        🎯 Generating Your Week 1 Content Calendar
      </h2>
      
      <div style={{
        width: '100%',
        height: '12px',
        backgroundColor: '#E5E7EB',
        borderRadius: '999px',
        overflow: 'hidden',
        marginBottom: '20px'
      }}>
        <div style={{
          width: `${progress}%`,
          height: '100%',
          backgroundColor: '#10B981',
          transition: 'width 0.5s ease'
        }} />
      </div>
      
      <p style={{ fontSize: '18px', fontWeight: '600', marginBottom: '30px', color: '#374151' }}>
        Crafting Day {currentDay} of {totalDays}
      </p>
      
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        gap: '12px',
        flexWrap: 'wrap'
      }}>
        {Array.from({ length: totalDays }, (_, i) => {
          const dayNum = i + 1;
          const isCompleted = i < completedDays.length;
          const isCurrent = i === currentDay - 1;
          
          return (
            <div
              key={i}
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '12px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isCompleted ? '#10B981' : isCurrent ? '#3B82F6' : '#F3F4F6',
                color: isCompleted || isCurrent ? 'white' : '#6B7280',
                fontWeight: '600',
                transition: 'all 0.3s ease',
                border: isCurrent ? '3px solid #1D4ED8' : 'none',
                boxShadow: isCurrent ? '0 4px 12px rgba(59, 130, 246, 0.3)' : 'none'
              }}
            >
              {isCompleted && <div style={{ fontSize: '24px' }}>✓</div>}
              {isCurrent && <div style={{ fontSize: '24px' }}>⏳</div>}
              {!isCompleted && !isCurrent && <div style={{ fontSize: '24px' }}>○</div>}
              <div style={{ fontSize: '14px', marginTop: '4px' }}>Day {dayNum}</div>
            </div>
          );
        })}
      </div>
      
      <p style={{ marginTop: '30px', color: '#6B7280', fontSize: '14px' }}>
        Generating content one day at a time for better quality and reliability
      </p>
    </div>
  );
};
