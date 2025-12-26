import React from 'react';

/**
 * ConditionalField renders its children only if the condition is met.
 * Useful for building dynamic forms with React Hook Form.
 */
export function ConditionalField({ condition, children, fallback = null }) {
  if (!condition) return fallback;
  
  return (
    <div className="animate-in fade-in slide-in-from-top-1 duration-200">
      {children}
    </div>
  );
}
