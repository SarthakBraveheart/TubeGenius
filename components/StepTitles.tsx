import React from 'react';
import { AppState, ViralTitle } from '../types';

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  onNext: () => void;
  onBack: () => void;
}

export const StepTitles: React.FC<Props> = ({ state, setState, onNext, onBack }) => {
  const handleSelect = (title: string) => {
    setState(prev => ({ ...prev, selectedTitle: title }));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-white">Top 10 Viral Titles</h2>
        <span className="text-sm text-gray-400">Select one to proceed</span>
      </div>

      <div className="grid gap-4">
        {state.generatedTitles.map((item: ViralTitle, idx) => (
          <div 
            key={idx}
            onClick={() => handleSelect(item.title)}
            className={`p-4 rounded-lg border-2 cursor-pointer transition-all flex items-center justify-between group
              ${state.selectedTitle === item.title 
                ? 'border-brand-500 bg-brand-900/30' 
                : 'border-gray-700 bg-gray-800 hover:border-gray-600'}`}
          >
            <div className="flex-1 pr-4">
              <h3 className="text-lg font-medium text-white mb-1 group-hover:text-brand-400 transition-colors">
                {item.title}
              </h3>
              <p className="text-xs text-gray-400">{item.reasoning}</p>
            </div>
            
            <div className="flex flex-col items-center justify-center pl-4 border-l border-gray-700 min-w-[80px]">
              <span className={`text-2xl font-bold ${item.viralityScore > 90 ? 'text-green-400' : item.viralityScore > 80 ? 'text-yellow-400' : 'text-gray-400'}`}>
                {item.viralityScore}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-gray-500">Score</span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-between pt-6 sticky bottom-0 bg-slate-900 py-4 border-t border-gray-800">
        <button
          onClick={onBack}
          className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
        >
          Back
        </button>
        <button
          onClick={onNext}
          disabled={!state.selectedTitle || state.isLoading}
          className="px-8 py-3 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-lg shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {state.isLoading ? 'Preparing Studio...' : 'Next: Create Thumbnail'}
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
        </button>
      </div>
    </div>
  );
};