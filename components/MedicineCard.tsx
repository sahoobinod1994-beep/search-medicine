import React from 'react';
import ReactMarkdown from 'react-markdown';
import { SearchResult } from '../types';
import { ExternalLink, Pill, AlertCircle, Share2, Search, ArrowRight } from 'lucide-react';

interface MedicineCardProps {
  data: SearchResult;
  onSearch: (term: string) => void;
}

export const MedicineCard: React.FC<MedicineCardProps> = ({ data, onSearch }) => {
  const { text, groundingChunks, uploadedImage, suggestions } = data;

  const handleShare = async () => {
    // Create a cleaner text version for sharing by removing some markdown syntax
    const cleanText = text.replace(/\*\*/g, '').replace(/###/g, '').replace(/\*/g, '•').replace(/!\[.*?\]\(.*?\)/g, ''); // Remove images from text share
    const shareData = {
      title: 'Sai Sanjivani Medicine Details',
      text: `Medicine Insights from Sai Sanjivani:\n\n${cleanText}\n\nSearch for more at: ${window.location.origin}`,
      url: window.location.href
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      // Fallback: Copy to clipboard
      try {
        await navigator.clipboard.writeText(shareData.text);
        alert('Details copied to clipboard!');
      } catch (err) {
        console.error('Failed to copy:', err);
      }
    }
  };

  // Check if we have suggestions (Typo correction mode)
  if (suggestions && suggestions.length > 0) {
    return (
      <div className="w-full max-w-2xl mx-auto space-y-6">
        <div className="bg-white rounded-[2rem] shadow-xl shadow-blue-900/5 border border-white/50 overflow-hidden relative p-8 text-center">
           <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-6">
             <Search className="w-8 h-8 text-amber-500" />
           </div>
           
           <h2 className="text-2xl font-bold text-slate-800 mb-2">Did you mean?</h2>
           <p className="text-slate-500 mb-8">We couldn't find an exact match, but here are some similar medicines:</p>

           <div className="space-y-3">
             {suggestions.map((suggestion, index) => (
               <button
                 key={index}
                 onClick={() => onSearch(suggestion)}
                 className="w-full flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition-all group bg-white shadow-sm"
               >
                 <span className="font-bold text-slate-700 text-lg group-hover:text-blue-700">{suggestion}</span>
                 <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-blue-500 transform group-hover:translate-x-1 transition-transform" />
               </button>
             ))}
           </div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      
      {/* Main Content Card */}
      <div className="bg-white rounded-[2rem] shadow-xl shadow-blue-900/5 border border-white/50 overflow-hidden relative">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-500 p-8 text-white relative overflow-hidden flex justify-between items-start">
          <div className="relative z-10">
            <h2 className="text-3xl font-bold flex items-center gap-3">
              <Pill className="w-8 h-8 opacity-90" />
              Medicine Insights
            </h2>
            <p className="text-blue-50 mt-2 text-base font-medium opacity-90 max-w-xl">
              Comprehensive details, composition, and affordable alternatives powered by AI.
            </p>
          </div>

          {/* Share Button */}
          <button 
            onClick={handleShare}
            className="relative z-10 p-2.5 bg-white/10 hover:bg-white/20 rounded-xl transition-all border border-white/10 backdrop-blur-md active:scale-95 group ml-4"
            aria-label="Share details"
            title="Share details"
          >
            <Share2 className="w-5 h-5 text-white opacity-90 group-hover:opacity-100" />
          </button>

          {/* Decorative background shapes */}
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-white opacity-10 rounded-full blur-3xl mix-blend-overlay pointer-events-none"></div>
          <div className="absolute bottom-0 left-10 w-32 h-32 bg-cyan-400 opacity-20 rounded-full blur-2xl mix-blend-overlay pointer-events-none"></div>
        </div>
        
        {/* Show Uploaded/Scanned Image if available */}
        {uploadedImage && (
          <div className="bg-slate-50 border-b border-slate-100 p-6 flex justify-center relative">
            <div className="relative group">
              <img 
                src={uploadedImage} 
                alt="Scanned Medicine" 
                className="max-h-64 rounded-xl shadow-md border border-slate-200 object-contain bg-white" 
              />
              <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] px-2 py-1 rounded-md backdrop-blur-sm">Source Image</span>
            </div>
          </div>
        )}

        <div className="p-8">
           <ReactMarkdown
            components={{
              // Headings
              h1: ({node, ...props}) => <h1 className="text-2xl font-bold text-slate-900 mb-6" {...props} />,
              h2: ({node, ...props}) => <h2 className="text-xl font-bold text-slate-800 mt-8 mb-4 border-b border-slate-100 pb-3" {...props} />,
              h3: ({node, ...props}) => (
                <h3 className="text-sm font-bold text-blue-600 mt-8 mb-4 flex items-center gap-2 uppercase tracking-widest bg-blue-50/50 w-fit px-3 py-1 rounded-full" {...props}>
                  {props.children}
                </h3>
              ),
              
              // Text styling
              p: ({node, ...props}) => <p className="text-slate-600 leading-relaxed mb-4 text-[15px]" {...props} />,
              strong: ({node, ...props}) => <span className="font-bold text-slate-900 bg-blue-50 px-1.5 py-0.5 rounded text-[15px]" {...props} />,
              
              // Images (from Text Search Markdown)
              img: ({node, ...props}) => (
                <div className="flex justify-center my-6">
                  <img 
                    className="max-h-64 rounded-xl shadow-md border border-slate-200 object-contain bg-white" 
                    {...props} 
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    alt={props.alt || "Medicine Image"}
                  />
                </div>
              ),

              // Lists
              ul: ({node, ...props}) => <ul className="space-y-3 my-5" {...props} />,
              li: ({node, ...props}) => (
                <li className="flex items-start gap-3 text-slate-700 bg-slate-50/50 p-4 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-transparent transition-all duration-300" {...props}>
                  <div className="mt-1.5 min-w-[8px] min-h-[8px] rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 shadow-sm" />
                  <div className="flex-1 leading-relaxed">{props.children}</div>
                </li>
              ),
            }}
           >
             {text}
           </ReactMarkdown>
        </div>
      </div>

      {/* Sources Section */}
      {groundingChunks && groundingChunks.length > 0 && (
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-sm border border-slate-200/60">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
            <ExternalLink className="w-3 h-3" />
            Verified Sources
          </h3>
          <div className="flex flex-wrap gap-2">
            {groundingChunks.map((chunk, idx) => {
              if (chunk.web?.uri) {
                return (
                  <a
                    key={idx}
                    href={chunk.web.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium bg-white text-slate-600 px-4 py-2 rounded-lg hover:bg-blue-50 hover:text-blue-600 transition-all border border-slate-200 hover:border-blue-200 truncate max-w-[240px] shadow-sm hover:shadow"
                  >
                    {chunk.web.title || new URL(chunk.web.uri).hostname}
                  </a>
                );
              }
              return null;
            })}
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <div className="flex items-start gap-4 p-5 bg-amber-50/80 backdrop-blur-sm text-amber-900 rounded-2xl text-sm border border-amber-100/50">
        <AlertCircle className="w-5 h-5 flex-shrink-0 text-amber-600" />
        <p className="opacity-90 leading-relaxed">
          <strong className="block text-amber-800 mb-1">Medical Disclaimer</strong>
          This information is generated by AI for educational purposes only. It is not a substitute for professional medical advice, diagnosis, or treatment. Always verify with a registered medical practitioner.
        </p>
      </div>
    </div>
  );
};