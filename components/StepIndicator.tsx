import React from 'react';
import { CheckoutStep } from '../types';
import { STEPS_LABELS } from '../constants';

interface Props {
  currentStep: CheckoutStep;
}

export const StepIndicator: React.FC<Props> = ({ currentStep }) => {
  const progress = (currentStep / (STEPS_LABELS.length - 1)) * 100;

  return (
    <div className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-gray-200 shadow-sm">
      <div className="max-w-3xl mx-auto px-4 py-4">
        <div className="flex justify-between items-center mb-2 text-xs font-semibold uppercase text-gray-500 tracking-wider">
          <span className="text-sixt-orange">Step {currentStep + 1}</span>
          <span>{STEPS_LABELS[currentStep]}</span>
        </div>
        <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
          <div 
            className="bg-sixt-orange h-full transition-all duration-500 ease-in-out" 
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};
