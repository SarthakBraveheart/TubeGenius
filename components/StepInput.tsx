import React, { useRef } from 'react';
import { AppState } from '../types';

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  onNext: () => void;
}

export const StepInput: React.FC<Props> = ({ state, setState, onNext }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        // Remove data url prefix for API (e.g. "data:video/mp4;base64,")
        const base64Content = base64String.split(',')[1];
        
        setState(prev => ({
          ...prev,
          inputMode: 'video',
          inputVideoData: base64Content,
          videoMimeType: file.type,
          inputText: `Uploaded Video: ${file.name}` // Fallback name
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold text-white">What are we creating today?</h2>
        <p className="text-gray-400">Enter a topic, paste a script, or upload a video to get started.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Text Input */}
        <div 
          className={`p-6 rounded-xl border-2 cursor-pointer transition-all ${state.inputMode === 'text' ? 'border-brand-500 bg-brand-900/20' : 'border-gray-700 bg-gray-800 hover:border-gray-600'}`}
          onClick={() => setState(prev => ({ ...prev, inputMode: 'text' }))}
        >
          <div className="mb-4 text-brand-500">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Topic / Script</h3>
          <textarea
            className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-brand-500 outline-none h-32 resize-none"
            placeholder="E.g., How to bake sourdough bread for beginners..."
            value={state.inputText}
            onChange={(e) => setState(prev => ({ ...prev, inputText: e.target.value, inputVideoData: null }))}
            onClick={(e) => e.stopPropagation()}
          />
        </div>

        {/* Video Upload */}
        <div 
          className={`p-6 rounded-xl border-2 cursor-pointer transition-all ${state.inputMode === 'video' ? 'border-brand-500 bg-brand-900/20' : 'border-gray-700 bg-gray-800 hover:border-gray-600'}`}
          onClick={() => {
            setState(prev => ({ ...prev, inputMode: 'video' }));
            fileInputRef.current?.click();
          }}
        >
          <div className="mb-4 text-purple-500">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Upload Video</h3>
          <div className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-gray-600 rounded-lg">
             {state.inputVideoData ? (
               <span className="text-green-400 font-medium">Video Loaded</span>
             ) : (
               <span className="text-gray-400 text-sm">Click to browse (MP4, MOV)</span>
             )}
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="video/*" 
            onChange={handleFileChange}
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={onNext}
          disabled={(!state.inputText && !state.inputVideoData) || state.isLoading}
          className="px-8 py-3 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-lg shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
        >
          {state.isLoading ? 'Analyzing...' : 'Analyze & Generate Titles'}
          {!state.isLoading && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>}
        </button>
      </div>
    </div>
  );
};