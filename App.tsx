import React, { useState } from 'react';
import { AppState, AspectRatio, ThumbnailStyle } from './types';
import { StepInput } from './components/StepInput';
import { StepTitles } from './components/StepTitles';
import { StepThumbnail } from './components/StepThumbnail';
import { StepScriptAudio } from './components/StepScriptAudio';
import { StepSEO } from './components/StepSEO';
import { generateViralTitles, transcribeVideo } from './services/geminiService';

const INITIAL_STATE: AppState = {
  step: 0,
  isLoading: false,
  error: null,
  inputMode: 'text',
  inputText: '',
  inputVideoData: null,
  videoMimeType: '',
  transcript: null,
  generatedTitles: [],
  selectedTitle: null,
  thumbnailConfig: {
    prompt: '',
    style: ThumbnailStyle.MrBeast,
    ratio: AspectRatio.Landscape,
    generatedImageUrls: [],
    selectedImageIndex: 0
  },
  scriptData: {
    originalText: '',
    rewrittenText: '',
    selectedVoice: 'Puck',
    chatHistory: []
  },
  seoData: null
};

const STEPS = ['Content', 'Titles', 'Thumbnail', 'Script & Audio', 'SEO'];

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(INITIAL_STATE);

  const nextStep = () => setState(prev => ({ ...prev, step: Math.min(prev.step + 1, STEPS.length - 1) }));
  const prevStep = () => setState(prev => ({ ...prev, step: Math.max(prev.step - 1, 0) }));

  // Handler for Step 0 -> Step 1 transition (Analysis)
  const handleInputAnalyze = async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      // If video exists, transcribe in parallel
      let transcript = null;
      if (state.inputVideoData && state.videoMimeType) {
        // Start transcription
        const transcriptPromise = transcribeVideo(state.inputVideoData, state.videoMimeType);
        // Start Titles generation (Note: titles gen usually needs prompt, here it might wait for transcript if we wanted to enforce it, 
        // but to keep it fast we can let titles generate on visual data while transcript happens, 
        // OR we await transcript first to give better titles. Let's await for better quality.)
        
        transcript = await transcriptPromise;
      }

      const titles = await generateViralTitles(
          state.inputText, 
          state.inputVideoData, 
          state.videoMimeType,
          transcript
      );
      
      setState(prev => ({ 
        ...prev, 
        generatedTitles: titles,
        transcript: transcript,
        isLoading: false,
        step: 1
      }));
    } catch (error) {
      console.error(error);
      setState(prev => ({ ...prev, isLoading: false, error: "Analysis failed. Please try again or use shorter content." }));
    }
  };

  const renderStep = () => {
    switch (state.step) {
      case 0:
        return <StepInput state={state} setState={setState} onNext={handleInputAnalyze} />;
      case 1:
        return <StepTitles state={state} setState={setState} onNext={nextStep} onBack={prevStep} />;
      case 2:
        return <StepThumbnail state={state} setState={setState} onNext={nextStep} onBack={prevStep} />;
      case 3:
        return <StepScriptAudio state={state} setState={setState} onNext={nextStep} onBack={prevStep} />;
      case 4:
        return <StepSEO state={state} setState={setState} onReset={() => setState(INITIAL_STATE)} onBack={prevStep} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-50 font-sans selection:bg-brand-500 selection:text-white pb-20">
      
      {/* Header */}
      <header className="sticky top-0 z-50 bg-slate-900/80 backdrop-blur-md border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-brand-500 to-purple-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
              TubeViral AI
            </span>
          </div>

          {/* Progress Indicator */}
          <div className="hidden md:flex items-center gap-2">
            {STEPS.map((label, idx) => (
              <div key={label} className="flex items-center">
                 <div 
                   className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                     state.step === idx ? 'bg-brand-500 text-white shadow-[0_0_15px_rgba(14,165,233,0.5)]' : 
                     state.step > idx ? 'bg-green-500 text-white' : 'bg-gray-800 text-gray-500'
                   }`}
                 >
                   {state.step > idx ? '✓' : idx + 1}
                 </div>
                 {idx < STEPS.length - 1 && (
                   <div className={`w-8 h-0.5 mx-1 transition-colors ${state.step > idx ? 'bg-green-500' : 'bg-gray-800'}`} />
                 )}
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Error Notification */}
        {state.error && (
          <div className="mb-6 p-4 bg-red-900/50 border border-red-500/50 text-red-200 rounded-lg flex items-center justify-between animate-fade-in">
            <span>{state.error}</span>
            <button onClick={() => setState(prev => ({...prev, error: null}))} className="text-white hover:text-red-300">×</button>
          </div>
        )}

        {renderStep()}

      </main>

    </div>
  );
};

export default App;