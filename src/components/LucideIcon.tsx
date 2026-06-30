import React from 'react';
import * as Icons from 'lucide-react';

interface LucideIconProps {
  name: string;
  className?: string;
  size?: number;
}

export const LucideIcon: React.FC<LucideIconProps> = ({ name, className = '', size = 20 }) => {
  // Safe cast to index the Icons object
  const IconComponent = (Icons as any)[name];
  
  if (!IconComponent) {
    // Fallback to HelpCircle if icon name is not found
    const Fallback = Icons.CircleHelp;
    return <Fallback className={className} size={size} />;
  }
  
  return <IconComponent className={className} size={size} />;
};

export default LucideIcon;
