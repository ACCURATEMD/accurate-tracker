// Button Component Utility for Consistent Styling
import React from 'react';

// Base Button Component with consistent styling
export const Button = ({ 
  variant = 'primary', 
  size = 'md', 
  disabled = false, 
  loading = false, 
  children, 
  className = '', 
  ...props 
}) => {
  const baseClasses = 'btn-override inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2';
  
  const variants = {
    primary: 'bg-blue-600 hover:bg-blue-700 focus:bg-blue-700 active:bg-blue-800 text-white focus:ring-blue-500',
    secondary: 'bg-gray-100 hover:bg-gray-200 focus:bg-gray-200 active:bg-gray-300 text-gray-700 border border-gray-300 focus:ring-gray-500 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200 dark:border-gray-600',
    success: 'bg-green-600 hover:bg-green-700 focus:bg-green-700 active:bg-green-800 text-white focus:ring-green-500',
    danger: 'bg-red-600 hover:bg-red-700 focus:bg-red-700 active:bg-red-800 text-white focus:ring-red-500',
    warning: 'bg-orange-600 hover:bg-orange-700 focus:bg-orange-700 active:bg-orange-800 text-white focus:ring-orange-500',
  };
  
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };
  
  const disabledClasses = disabled || loading 
    ? 'opacity-50 cursor-not-allowed' 
    : '';
  
  const finalClassName = [
    baseClasses,
    variants[variant],
    sizes[size],
    disabledClasses,
    className
  ].filter(Boolean).join(' ');
  
  return (
    <button
      className={finalClassName}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
      )}
      {children}
    </button>
  );
};

// Specific button types for common use cases
export const PrimaryButton = (props) => <Button variant="primary" {...props} />;
export const SecondaryButton = (props) => <Button variant="secondary" {...props} />;
export const SuccessButton = (props) => <Button variant="success" {...props} />;
export const DangerButton = (props) => <Button variant="danger" {...props} />;
export const WarningButton = (props) => <Button variant="warning" {...props} />;

// Usage examples:
/*
import { Button, PrimaryButton, SecondaryButton } from './ButtonUtils';

<PrimaryButton onClick={handleSubmit}>Submit</PrimaryButton>
<SecondaryButton onClick={handleCancel}>Cancel</SecondaryButton>
<Button variant="success" loading={isLoading}>Save Changes</Button>
*/
