// Button Test Component - Use this to test if all buttons are working correctly
import React from 'react';
import { Button, PrimaryButton, SecondaryButton, SuccessButton, DangerButton, WarningButton } from './ButtonUtils';

const ButtonTest = () => {
  const handleClick = (buttonType) => {
    alert(`${buttonType} button clicked! It's working correctly.`);
  };

  return (
    <div className="p-8 space-y-8 bg-gray-100 dark:bg-gray-800 min-h-screen">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
          Button Test Page
        </h1>
        
        {/* New Button Components */}
        <div className="bg-white dark:bg-gray-700 rounded-lg p-6 shadow-lg mb-8">
          <h2 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-200">
            New Button Components (Recommended)
          </h2>
          <div className="flex flex-wrap gap-4">
            <PrimaryButton onClick={() => handleClick('Primary')}>
              Primary Button
            </PrimaryButton>
            <SecondaryButton onClick={() => handleClick('Secondary')}>
              Secondary Button  
            </SecondaryButton>
            <SuccessButton onClick={() => handleClick('Success')}>
              Success Button
            </SuccessButton>
            <DangerButton onClick={() => handleClick('Danger')}>
              Danger Button
            </DangerButton>
            <WarningButton onClick={() => handleClick('Warning')}>
              Warning Button
            </WarningButton>
            <Button variant="primary" loading>
              Loading Button
            </Button>
            <Button variant="secondary" disabled>
              Disabled Button
            </Button>
          </div>
        </div>

        {/* Fixed Legacy Buttons */}
        <div className="bg-white dark:bg-gray-700 rounded-lg p-6 shadow-lg">
          <h2 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-200">
            Fixed Legacy Buttons (Updated with btn-override class)
          </h2>
          <div className="flex flex-wrap gap-4">
            <button
              onClick={() => handleClick('Legacy Blue')}
              className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:bg-blue-700 active:bg-blue-800 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Blue Button
            </button>
            <button
              onClick={() => handleClick('Legacy Green')}
              className="btn-override px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:bg-green-700 active:bg-green-800 transition-colors focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              Green Button
            </button>
            <button
              onClick={() => handleClick('Legacy Red')}
              className="btn-override px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:bg-red-700 active:bg-red-800 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              Red Button
            </button>
            <button
              onClick={() => handleClick('Legacy Orange')}
              className="btn-override px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 focus:bg-orange-700 active:bg-orange-800 transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              Orange Button
            </button>
            <button
              onClick={() => handleClick('Legacy Gray')}
              className="btn-override px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              Gray Button
            </button>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6 border border-blue-200 dark:border-blue-800">
          <h2 className="text-xl font-semibold mb-4 text-blue-800 dark:text-blue-200">
            Instructions
          </h2>
          <ul className="list-disc list-inside space-y-2 text-blue-700 dark:text-blue-300">
            <li>All buttons should be clickable and show hover effects</li>
            <li>Buttons should have proper focus states (press Tab to navigate)</li>
            <li>The loading button should show a spinner</li>
            <li>The disabled button should not be clickable</li>
            <li>All button text should be clearly visible</li>
            <li>Hover effects should work smoothly</li>
          </ul>
          
          <div className="mt-4 p-3 bg-green-100 dark:bg-green-900/20 rounded border border-green-200 dark:border-green-800">
            <p className="text-sm text-green-700 dark:text-green-300">
              ✅ If all buttons work correctly, your button fixes have been successful!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ButtonTest;
