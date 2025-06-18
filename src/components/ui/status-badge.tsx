import React from 'react';

type StatusType = 'present' | 'absent' | 'late' | 'missed' | 'default';

interface StatusBadgeProps {
  status: string;
  type?: StatusType;
  className?: string;
}

const getStatusStyles = (type: StatusType): string => {
  switch (type) {
    case 'present':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
    case 'absent':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
    case 'late':
      return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300';
    case 'missed':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
  }
};

const mapStatusToType = (status: string): StatusType => {
  const lowerStatus = status.toLowerCase();
  
  if (lowerStatus.includes('present') || lowerStatus.includes('presente')) {
    return 'present';
  } else if (lowerStatus.includes('absent') || lowerStatus.includes('ausente')) {
    return 'absent';
  } else if (lowerStatus.includes('late') || lowerStatus.includes('atrasado')) {
    return 'late';
  } else if (lowerStatus.includes('missed') || lowerStatus.includes('faltou')) {
    return 'missed';
  } else {
    return 'default';
  }
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ 
  status, 
  type, 
  className = '' 
}) => {
  // Determinar o tipo se não for fornecido
  const statusType = type || mapStatusToType(status);
  const badgeStyles = getStatusStyles(statusType);
  
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badgeStyles} ${className}`}>
      {status}
    </span>
  );
};