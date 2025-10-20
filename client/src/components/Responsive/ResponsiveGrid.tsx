import React from 'react';

interface ResponsiveGridProps {
  children: React.ReactNode;
  className?: string;
  cols?: {
    default?: number;
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
  };
}

const ResponsiveGrid: React.FC<ResponsiveGridProps> = ({ 
  children, 
  className = '',
  cols = { default: 1, sm: 2, lg: 3 }
}) => {
  const getGridClasses = () => {
    const baseClasses = 'grid gap-4 sm:gap-6';
    
    const colClasses = [
      cols.default ? `grid-cols-${cols.default}` : 'grid-cols-1',
      cols.sm ? `sm:grid-cols-${cols.sm}` : '',
      cols.md ? `md:grid-cols-${cols.md}` : '',
      cols.lg ? `lg:grid-cols-${cols.lg}` : '',
      cols.xl ? `xl:grid-cols-${cols.xl}` : '',
    ].filter(Boolean).join(' ');
    
    return `${baseClasses} ${colClasses}`;
  };

  return (
    <div className={`${getGridClasses()} ${className}`}>
      {children}
    </div>
  );
};

export default ResponsiveGrid;
