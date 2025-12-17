import React, { useEffect, useState, useRef } from 'react';
import { AppState, AspectRatio, ThumbnailStyle } from '../types';
import { 
  generateThumbnailPromptSuggestion, 
  generateThumbnailImage, 
  enhanceThumbnailPrompt, 
  editThumbnailImage,
  extractImageStyle
} from '../services/geminiService';

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  onNext: () => void;
  onBack: () => void;
}

export const StepThumbnail: React.FC<Props> = ({ state, setState, onNext, onBack }) => {
  const [refineText, setRefineText] = useState('');
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [isAnalyzingStyle, setIsAnalyzingStyle] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-generate a prompt suggestion when entering this step
  useEffect(() => {
    if (!state.thumbnailConfig.prompt && state.selectedTitle) {
      const fetchSuggestion = async () => {
        try {
           const context = state.inputMode === 'text' ? state.inputText : "A viral video about " + state.selectedTitle;
           const suggestedPrompt = await generateThumbnailPromptSuggestion(context, state.selectedTitle!);
           setState(prev => ({
             ...prev,
             thumbnailConfig: { ...prev.thumbnailConfig, prompt: suggestedPrompt }
           }));
        } catch (e) {
          console.error("Failed to suggest prompt", e);
        }
      };
      fetchSuggestion();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.selectedTitle]);

  const updateConfig = (key: string, value: any) => {
    setState(prev => ({
      ...prev,
      thumbnailConfig: { ...prev.thumbnailConfig, [key]: value }
    }));
  };

  const handleGenerate = async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      const imageUrls = await generateThumbnailImage(
        state.thumbnailConfig.prompt,
        state.thumbnailConfig.style,
        state.thumbnailConfig.ratio,
        state.thumbnailConfig.analyzedStyle
      );
      setState(prev => ({
        ...prev,
        isLoading: false,
        thumbnailConfig: { 
          ...prev.thumbnailConfig, 
          generatedImageUrls: imageUrls,
          selectedImageIndex: 0 // Reset selection to first
        }
      }));
    } catch (e) {
      setState(prev => ({ ...prev, isLoading: false, error: "Failed to generate images. Please try again." }));
    }
  };

  const handleEnhancePrompt = async () => {
    if (!state.thumbnailConfig.prompt) return;
    setIsEnhancing(true);
    try {
      const enhanced = await enhanceThumbnailPrompt(state.thumbnailConfig.prompt);
      updateConfig('prompt', enhanced);
    } catch (e) {
      console.error(e);
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleRefineImage = async () => {
    const selectedUrl = state.thumbnailConfig.generatedImageUrls[state.thumbnailConfig.selectedImageIndex];
    if (!selectedUrl || !refineText) return;

    setIsRefining(true);
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      const newImage = await editThumbnailImage(selectedUrl, refineText);
      // Replace the currently selected image with the refined one
      const newUrls = [...state.thumbnailConfig.generatedImageUrls];
      newUrls[state.thumbnailConfig.selectedImageIndex] = newImage;
      
      setState(prev => ({
        ...prev,
        isLoading: false,
        thumbnailConfig: { ...prev.thumbnailConfig, generatedImageUrls: newUrls }
      }));
      setRefineText('');
    } catch (e) {
      setState(prev => ({ ...prev, isLoading: false, error: "Failed to refine image." }));
    } finally {
      setIsRefining(false);
    }
  };

  const handleRestyle = async () => {
    // Pick a random style distinct from current
    const styles = Object.values(ThumbnailStyle);
    let newStyle = styles[Math.floor(Math.random() * styles.length)];
    if (styles.length > 1) {
        while (newStyle === state.thumbnailConfig.style) {
            newStyle = styles[Math.floor(Math.random() * styles.length)];
        }
    }
    
    // Update State
    updateConfig('style', newStyle);
    
    // Trigger Generate
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      const imageUrls = await generateThumbnailImage(
        state.thumbnailConfig.prompt,
        newStyle,
        state.thumbnailConfig.ratio,
        state.thumbnailConfig.analyzedStyle
      );
      setState(prev => ({
        ...prev,
        isLoading: false,
        thumbnailConfig: { 
          ...prev.thumbnailConfig, 
          style: newStyle, 
          generatedImageUrls: imageUrls,
          selectedImageIndex: 0
        }
      }));
    } catch (e) {
      setState(prev => ({ ...prev, isLoading: false, error: "Restyle failed." }));
    }
  };

  const handleReferenceImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        // Update state with image
        updateConfig('referenceImage', base64String);
        
        // Auto-analyze
        setIsAnalyzingStyle(true);
        try {
          const styleDescription = await extractImageStyle(base64String);
          updateConfig('analyzedStyle', styleDescription);
        } catch (error) {
          console.error("Analysis failed", error);
        } finally {
          setIsAnalyzingStyle(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const downloadSelectedImage = () => {
    const selectedUrl = state.thumbnailConfig.generatedImageUrls[state.thumbnailConfig.selectedImageIndex];
    if (selectedUrl) {
      const link = document.createElement('a');
      link.href = selectedUrl;
      link.download = `thumbnail-variant-${state.thumbnailConfig.selectedImageIndex + 1}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const hasImages = state.thumbnailConfig.generatedImageUrls.length > 0;

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
      
      {/* Controls Panel */}
      <div className="lg:col-span-4 space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-white mb-4">Thumbnail Maker</h2>
          <div className="flex justify-between items-center mb-1">
             <label className="block text-sm font-medium text-gray-400">Image Prompt</label>
             <button 
               onClick={handleEnhancePrompt}
               disabled={isEnhancing || !state.thumbnailConfig.prompt}
               className="text-xs flex items-center gap-1 text-brand-400 hover:text-brand-300 disabled:opacity-50"
             >
               {isEnhancing ? 'Enhancing...' : '✨ Enhance Prompt'}
             </button>
          </div>
          <p className="text-xs text-gray-500 mb-2">Describe the scene exactly. Text will NOT be added unless you ask for it.</p>
          <textarea
            className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-brand-500 outline-none h-32 resize-none text-sm transition-all"
            value={state.thumbnailConfig.prompt}
            onChange={(e) => updateConfig('prompt', e.target.value)}
          />
        </div>

        {/* Reference Image Section */}
        <div className="bg-gray-800 p-3 rounded-lg border border-gray-700">
           <label className="block text-sm font-medium text-gray-300 mb-2 flex justify-between">
             Reference Style
             {state.thumbnailConfig.analyzedStyle && (
                <span className="text-xs text-green-400 font-normal">Style Analyzed ✓</span>
             )}
           </label>
           
           {!state.thumbnailConfig.referenceImage ? (
             <div 
               onClick={() => fileInputRef.current?.click()}
               className="border-2 border-dashed border-gray-600 rounded-md p-4 text-center cursor-pointer hover:border-gray-500 transition-colors"
             >
               <span className="text-xs text-gray-400 block">Upload an image to copy its style</span>
               <span className="text-[10px] text-gray-500">(Color, lighting, mood)</span>
             </div>
           ) : (
             <div className="relative group">
                <img 
                  src={state.thumbnailConfig.referenceImage} 
                  alt="Ref" 
                  className="w-full h-24 object-cover rounded-md opacity-70 group-hover:opacity-100 transition-opacity" 
                />
                <button 
                  onClick={() => {
                      updateConfig('referenceImage', undefined);
                      updateConfig('analyzedStyle', undefined);
                  }}
                  className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
                {isAnalyzingStyle && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded-md">
                        <div className="animate-spin h-5 w-5 border-2 border-brand-500 rounded-full border-t-transparent"></div>
                    </div>
                )}
             </div>
           )}
           <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleReferenceImageUpload} />
           
           {state.thumbnailConfig.analyzedStyle && (
              <div className="mt-2 text-[10px] text-gray-400 leading-tight bg-gray-900 p-2 rounded">
                 Using reference: {state.thumbnailConfig.analyzedStyle.slice(0, 60)}...
              </div>
           )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">Aspect Ratio</label>
          <div className="flex gap-2">
            {Object.values(AspectRatio).map((ratio) => (
              <button
                key={ratio}
                onClick={() => updateConfig('ratio', ratio)}
                className={`flex-1 py-2 px-3 rounded-md border text-sm font-medium transition-all ${
                  state.thumbnailConfig.ratio === ratio
                    ? 'bg-brand-600 border-brand-500 text-white'
                    : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">Style Preset</label>
          <div className="grid grid-cols-2 gap-2 h-48 overflow-y-auto pr-1 custom-scrollbar">
            {(Object.keys(ThumbnailStyle) as Array<keyof typeof ThumbnailStyle>).map((key) => (
              <button
                key={key}
                onClick={() => updateConfig('style', ThumbnailStyle[key])}
                className={`text-left p-2 rounded-md border text-xs transition-all ${
                  state.thumbnailConfig.style === ThumbnailStyle[key]
                    ? 'bg-brand-900/50 border-brand-500 text-brand-200'
                    : 'bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700'
                }`}
              >
                <span className="block font-bold mb-0.5">{key}</span>
                <span className="opacity-70 text-[10px] leading-tight block truncate">{ThumbnailStyle[key]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleGenerate}
            disabled={state.isLoading}
            className="flex-1 py-3 bg-accent-500 hover:bg-red-600 text-white font-bold rounded-lg shadow-lg disabled:opacity-50 transition-all"
          >
            {state.isLoading ? 'Generating Variants...' : 'Generate 2 Variants'}
          </button>
          
          <button
            onClick={handleRestyle}
            disabled={state.isLoading}
            className="px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg shadow-lg disabled:opacity-50 transition-all flex items-center justify-center tooltip"
            title="Randomize style and regenerate"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          </button>
        </div>
      </div>

      {/* Preview Panel */}
      <div className="lg:col-span-8 flex flex-col">
        
        {/* Main Preview Area - Shows 2 variants if available */}
        <div className="flex-1 bg-black rounded-xl border-2 border-gray-800 overflow-hidden min-h-[400px] relative p-4">
          {state.isLoading && (
            <div className="absolute inset-0 flex flex-col gap-4 items-center justify-center bg-black/80 z-20">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-500"></div>
              <p className="text-gray-400 animate-pulse">Designing variants...</p>
            </div>
          )}
          
          {hasImages ? (
            <div className="h-full grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.thumbnailConfig.generatedImageUrls.map((url, idx) => (
                <div 
                  key={idx}
                  onClick={() => updateConfig('selectedImageIndex', idx)}
                  className={`relative cursor-pointer group rounded-lg overflow-hidden border-2 transition-all ${
                    state.thumbnailConfig.selectedImageIndex === idx 
                    ? 'border-brand-500 ring-2 ring-brand-500/50' 
                    : 'border-transparent hover:border-gray-600'
                  }`}
                >
                  <img 
                    src={url} 
                    alt={`Variant ${idx + 1}`} 
                    className="w-full h-full object-contain bg-gray-900/50"
                  />
                  <div className={`absolute top-2 left-2 px-2 py-1 rounded text-xs font-bold ${
                    state.thumbnailConfig.selectedImageIndex === idx ? 'bg-brand-600 text-white' : 'bg-black/60 text-gray-300'
                  }`}>
                    Variant {idx + 1}
                  </div>
                  {state.thumbnailConfig.selectedImageIndex === idx && (
                     <div className="absolute inset-0 bg-brand-500/10 pointer-events-none" />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-gray-600">
              <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              <p>Configure settings and hit Generate to see 2 options</p>
            </div>
          )}
        </div>

        {/* Actions Bar */}
        <div className="mt-4 flex flex-col md:flex-row gap-4 items-stretch">
           {/* Refine Box */}
           {hasImages && (
              <div className="flex-1 p-3 bg-gray-800/50 rounded-lg border border-gray-700 flex gap-2 items-center">
                 <input 
                   type="text" 
                   value={refineText}
                   onChange={(e) => setRefineText(e.target.value)}
                   placeholder={`Edit Variant ${state.thumbnailConfig.selectedImageIndex + 1} (e.g. make it darker)...`}
                   className="flex-1 bg-gray-900 border border-gray-700 rounded px-3 py-2 text-white focus:ring-1 focus:ring-brand-500 outline-none text-sm"
                   onKeyDown={(e) => e.key === 'Enter' && handleRefineImage()}
                 />
                 <button 
                   onClick={handleRefineImage}
                   disabled={state.isLoading || !refineText}
                   className="px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white text-xs font-bold rounded disabled:opacity-50"
                 >
                   {isRefining ? '...' : 'Apply'}
                 </button>
              </div>
           )}

           {/* Download Button */}
           {hasImages && (
             <button
              onClick={downloadSelectedImage}
              className="px-4 py-3 bg-gray-700 hover:bg-gray-600 text-brand-300 font-semibold rounded-lg border border-gray-600 flex items-center justify-center gap-2 transition-colors"
             >
               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
               Download
             </button>
           )}
        </div>

        <div className="flex justify-between pt-6 mt-4 md:mt-auto">
          <button
            onClick={onBack}
            className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            Back
          </button>
          <button
            onClick={onNext}
            disabled={!hasImages}
            className="px-8 py-3 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-lg shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            Next: Script & Audio
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
};