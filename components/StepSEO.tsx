import React, { useEffect } from 'react';
import { AppState } from '../types';
import { generateSEOMetadata } from '../services/geminiService';

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  onReset: () => void;
  onBack: () => void;
}

const CopyButton = ({ text }: { text: string }) => {
  const [copied, setCopied] = React.useState(false);
  
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button 
      onClick={handleCopy}
      className={`absolute top-2 right-2 p-1.5 rounded-md text-xs font-medium transition-colors ${copied ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
    >
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
};

export const StepSEO: React.FC<Props> = ({ state, setState, onReset, onBack }) => {
  
  useEffect(() => {
    if (!state.seoData && !state.isLoading) {
      const fetchSEO = async () => {
        setState(prev => ({ ...prev, isLoading: true }));
        try {
          const data = await generateSEOMetadata(state.scriptData.rewrittenText, state.selectedTitle!);
          setState(prev => ({ ...prev, seoData: data, isLoading: false }));
        } catch (e) {
          setState(prev => ({ ...prev, isLoading: false, error: "Failed to generate SEO data." }));
        }
      };
      fetchSEO();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (state.isLoading || !state.seoData) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-4">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-brand-500"></div>
        <p className="text-xl text-gray-400">Optimizing Metadata & SEO...</p>
      </div>
    );
  }

  const { title, description, hashtags, keywords, pinnedComment, instagramCaption } = state.seoData;

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-white mb-2">Ready to Publish!</h2>
        <p className="text-gray-400">Here is your fully optimized metadata package.</p>
      </div>

      <div className="grid gap-6">
        
        {/* Title */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 relative group">
          <h3 className="text-sm font-semibold text-brand-400 uppercase tracking-wider mb-2">Optimized Title</h3>
          <p className="text-xl text-white font-medium pr-12">{title}</p>
          <CopyButton text={title} />
        </div>

        {/* Description */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 relative group">
          <h3 className="text-sm font-semibold text-brand-400 uppercase tracking-wider mb-2">Description</h3>
          <div className="text-gray-300 whitespace-pre-wrap text-sm pr-12 h-40 overflow-y-auto custom-scrollbar">{description}</div>
          <CopyButton text={description} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Hashtags */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 relative group">
            <h3 className="text-sm font-semibold text-brand-400 uppercase tracking-wider mb-2">Hashtags</h3>
            <div className="flex flex-wrap gap-2 pr-8">
              {hashtags.map(tag => (
                <span key={tag} className="text-blue-400 text-sm">{tag}</span>
              ))}
            </div>
            <CopyButton text={hashtags.join(' ')} />
          </div>

          {/* Keywords */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 relative group">
            <h3 className="text-sm font-semibold text-brand-400 uppercase tracking-wider mb-2">Backend Keywords</h3>
            <p className="text-gray-300 text-sm pr-12">{keywords.join(', ')}</p>
            <CopyButton text={keywords.join(', ')} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           {/* Pinned Comment */}
           <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 relative group">
            <h3 className="text-sm font-semibold text-brand-400 uppercase tracking-wider mb-2">Pinned Comment</h3>
            <p className="text-gray-300 text-sm pr-12">{pinnedComment}</p>
            <CopyButton text={pinnedComment} />
          </div>

          {/* IG Caption */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 relative group">
            <h3 className="text-sm font-semibold text-brand-400 uppercase tracking-wider mb-2">Instagram Caption</h3>
            <p className="text-gray-300 text-sm pr-12 whitespace-pre-wrap">{instagramCaption}</p>
            <CopyButton text={instagramCaption} />
          </div>
        </div>

      </div>

      <div className="flex justify-center pt-8 gap-4">
        <button
          onClick={onBack}
          className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-lg shadow-lg transition-colors"
        >
          Back to Script
        </button>
        
        <button
          onClick={onReset}
          className="px-8 py-3 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-lg shadow-lg flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          Start New Project
        </button>
      </div>
    </div>
  );
};