import React from 'react';

export const LoadingSpinner: React.FC<{ message?: string }> = ({ message = "Loading..." }) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-6">
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 rounded-full border-4 border-blue-100 opacity-50"></div>
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-600 border-r-cyan-500 animate-spin"></div>
      </div>
      <p className="text-slate-500 font-medium animate-pulse bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-cyan-600">
        {message}
      </p>
    </div>
  );
};