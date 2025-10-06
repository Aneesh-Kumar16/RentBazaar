import React from 'react';

const RBLogo = ({ size = 'md', className = '' }) => {
  const sizeClasses = {
    sm: 'w-8 h-8 text-lg',
    md: 'w-12 h-12 text-2xl',
    lg: 'w-16 h-16 text-3xl',
    xl: 'w-20 h-20 text-4xl'
  };

  return (
    <div className={`relative ${sizeClasses[size]} ${className}`}>
      <div className="w-full h-full bg-gradient-to-br from-teal-600 to-teal-700 rounded-xl flex items-center justify-center shadow-lg relative overflow-hidden">
        <span className="text-white font-bold drop-shadow-sm">RB</span>
        <div className="absolute top-2 right-2 w-2 h-2 bg-teal-400 rounded-full"></div>
      </div>
    </div>
  );
};

export default RBLogo;
