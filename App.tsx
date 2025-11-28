import React, { useState, useRef, useEffect } from 'react';
import { Search, X, Activity, Zap, HeartPulse, ScanLine, Smartphone, ChevronRight, AlertTriangle } from 'lucide-react';
import { searchMedicine, analyzeMedicineImage, quickCompositionCheck } from './services/gemini';
import { AppState, SearchResult } from './types';
import { MedicineCard } from './components/MedicineCard';
import { LoadingSpinner } from './components/LoadingSpinner';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.HOME);
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [quickFact, setQuickFact] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Debounced quick fact check
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.length > 3 && state === AppState.HOME) {
        const fact = await quickCompositionCheck(query);
        setQuickFact(fact);
      } else {
        setQuickFact(null);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [query, state]);

  // Clean up camera stream if component unmounts or state changes away from CAMERA
  useEffect(() => {
    return () => {
      if (state !== AppState.CAMERA) {
        stopCameraStream();
      }
    };
  }, [state]);

  const performSearch = async (searchTerm: string) => {
    if (!searchTerm.trim()) return;

    setQuery(searchTerm); // Sync UI with search term
    setState(AppState.SEARCHING);
    setLoadingMessage(`Searching for ${searchTerm}...`);
    setQuickFact(null);
    setErrorMessage('');

    try {
      const data = await searchMedicine(searchTerm);
      setResult(data);
      setState(AppState.RESULTS);
    } catch (error) {
      console.error(error);
      setErrorMessage("We couldn't find details for this medicine. Please check your spelling or internet connection.");
      setState(AppState.ERROR);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(query);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processImage(file);
  };

  const processImage = (file: File | Blob) => {
    setState(AppState.SCANNING);
    setLoadingMessage("Analyzing medicine image...");
    setErrorMessage('');

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const base64String = reader.result as string;
          const base64Data = base64String.split(',')[1];
          
          const text = await analyzeMedicineImage(base64Data);
          setResult({ 
            text, 
            groundingChunks: [], 
            uploadedImage: base64String // Store the image to display it later
          });
          setState(AppState.RESULTS);
        } catch (innerError) {
          console.error("Image processing inner error:", innerError);
          setErrorMessage("We couldn't analyze the image. Please ensure the medicine name or handwriting is clear and well-lit.");
          setState(AppState.ERROR);
        }
      };
      reader.onerror = () => {
        setErrorMessage("Failed to read the image file. Please try again with a different image.");
        setState(AppState.ERROR);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Image processing error:", error);
      setErrorMessage("An unexpected error occurred while processing the image.");
      setState(AppState.ERROR);
    }
  };

  // --- Camera Logic ---

  const startCamera = async () => {
    try {
      setState(AppState.CAMERA);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' } // Prefer back camera
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera access denied:", err);
      alert("Could not access camera. Please check permissions or use Upload Image.");
      setState(AppState.HOME);
    }
  };

  const stopCameraStream = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        canvas.toBlob((blob) => {
           if (blob) {
             stopCameraStream();
             processImage(blob);
           }
        }, 'image/jpeg', 0.8);
      }
    }
  };

  const closeCamera = () => {
    stopCameraStream();
    setState(AppState.HOME);
  };

  const resetApp = () => {
    stopCameraStream();
    setState(AppState.HOME);
    setQuery('');
    setResult(null);
    setQuickFact(null);
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-emerald-50 to-cyan-100 text-slate-900 flex flex-col font-sans selection:bg-teal-200 selection:text-teal-900">
      
      {/* Camera Overlay */}
      {state === AppState.CAMERA && (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col">
          <div className="relative flex-1 bg-black overflow-hidden">
             <video 
               ref={videoRef} 
               autoPlay 
               playsInline 
               className="absolute inset-0 w-full h-full object-cover opacity-80"
             />
             <canvas ref={canvasRef} className="hidden" />
             
             {/* Scanner Overlay UI */}
             <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                {/* Visual Frame */}
                <div className="w-72 h-72 rounded-3xl relative flex flex-col justify-between p-1">
                   {/* Gradient Border Mask Effect */}
                   <div className="absolute inset-0 border-2 border-transparent rounded-3xl bg-gradient-to-tr from-emerald-400 to-teal-600 opacity-50 [mask-image:linear-gradient(black,black),linear-gradient(black,black)] [mask-clip:content-box,border-box] [mask-composite:exclude]"></div>
                   
                   {/* Corner Accents */}
                   <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-emerald-400 rounded-tl-xl drop-shadow-[0_0_10px_rgba(52,211,153,0.8)]"></div>
                   <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-emerald-400 rounded-tr-xl drop-shadow-[0_0_10px_rgba(52,211,153,0.8)]"></div>
                   <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-emerald-400 rounded-bl-xl drop-shadow-[0_0_10px_rgba(52,211,153,0.8)]"></div>
                   <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-emerald-400 rounded-br-xl drop-shadow-[0_0_10px_rgba(52,211,153,0.8)]"></div>

                   {/* Scanning Animation Line */}
                   <div className="absolute top-1/2 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_20px_rgba(52,211,153,1)] animate-[scan_2s_ease-in-out_infinite]"></div>
                </div>
                <div className="mt-8 bg-black/60 backdrop-blur-md px-6 py-2.5 rounded-full border border-white/10">
                  <p className="text-white/90 text-sm font-medium tracking-wide">Scan medicine or handwriting</p>
                </div>
             </div>
             
             {/* Close Button */}
             <button 
               onClick={closeCamera}
               className="absolute top-6 left-6 p-2.5 bg-black/30 text-white rounded-full backdrop-blur-md z-20 hover:bg-white/20 transition-all border border-white/10"
             >
               <X className="w-6 h-6" />
             </button>
          </div>

          {/* Camera Controls */}
          <div className="bg-black/90 backdrop-blur-xl py-8 flex justify-center items-center relative z-20 pb-12 border-t border-white/10">
             <button 
               onClick={capturePhoto}
               className="w-20 h-20 rounded-full border-4 border-white/30 flex items-center justify-center active:scale-90 transition-all duration-200 group relative"
             >
               <div className="absolute inset-0 rounded-full bg-white/20 scale-110 group-hover:scale-125 transition-transform duration-500 opacity-0 group-hover:opacity-100"></div>
               <div className="w-16 h-16 bg-white rounded-full shadow-[0_0_20px_rgba(255,255,255,0.5)] group-hover:shadow-[0_0_30px_rgba(255,255,255,0.8)] transition-all"></div>
             </button>
          </div>
        </div>
      )}

      {/* Main App Content */}
      <div className={`${state === AppState.CAMERA ? 'hidden' : 'flex'} flex-col min-h-screen`}>
        {/* Header */}
        <header className="bg-white/70 backdrop-blur-lg border-b border-emerald-100/50 sticky top-0 z-50">
          <div className="max-w-4xl mx-auto px-4 py-4 flex justify-between items-center">
            <div className="flex items-center gap-2.5 cursor-pointer group" onClick={resetApp}>
              <div className="bg-gradient-to-br from-emerald-500 to-teal-500 text-white p-2.5 rounded-xl shadow-lg shadow-emerald-500/20 group-hover:shadow-emerald-500/30 transition-all duration-300">
                <HeartPulse className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-teal-700 to-emerald-600 tracking-tight">
                  Sai Sanjivani
                </h1>
                <p className="text-[10px] uppercase font-bold text-emerald-600/60 tracking-widest leading-none">Pharmacy Assistant</p>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 max-w-4xl mx-auto w-full p-4 flex flex-col relative">
          
          {/* SEARCH BAR SECTION */}
          {(state === AppState.HOME || state === AppState.SEARCHING) && (
            <div className="flex-1 flex flex-col justify-center items-center -mt-20">
              <div className="w-full max-w-lg space-y-8">
                <div className="text-center space-y-3">
                  <h2 className="text-4xl font-extrabold text-slate-800 tracking-tight">
                    Search <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500">Medicines</span>
                  </h2>
                  <p className="text-slate-500 text-lg">Instant composition, prices, and alternatives.</p>
                </div>

                {/* Search Input Box */}
                <form onSubmit={handleSearchSubmit} className="relative group z-10">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
                  </div>
                  <input
                    type="text"
                    className="block w-full pl-12 pr-4 py-5 bg-white border border-slate-200 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-lg"
                    placeholder="Type medicine name..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  {/* Decorative Glow */}
                  <div className="absolute -inset-1 bg-gradient-to-r from-emerald-400 to-teal-400 rounded-2xl opacity-0 group-focus-within:opacity-20 blur-xl transition-opacity duration-500 -z-10"></div>
                </form>

                {/* Quick Fact Tooltip/Card */}
                {quickFact && (
                  <div className="bg-gradient-to-r from-teal-600 to-emerald-600 text-white p-5 rounded-2xl shadow-xl shadow-emerald-500/20 animate-in fade-in slide-in-from-bottom-2 border border-white/10 backdrop-blur-md">
                    <div className="flex items-center gap-2 mb-2 text-xs font-bold uppercase tracking-wider text-white/90">
                      <Zap className="w-3.5 h-3.5" />
                      Quick Insight
                    </div>
                    <p className="font-medium text-lg leading-relaxed">{quickFact}</p>
                  </div>
                )}

                {/* Quick Actions */}
                <div className="grid grid-cols-2 gap-5">
                  <button 
                    onClick={startCamera}
                    className="relative overflow-hidden flex flex-col items-center justify-center p-6 bg-white/60 backdrop-blur-sm border border-white/60 rounded-3xl shadow-sm hover:shadow-xl hover:shadow-emerald-500/10 hover:border-emerald-200 transition-all duration-300 group"
                  >
                    <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-teal-400 text-white rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/20 group-hover:scale-110 transition-transform duration-300">
                      <ScanLine className="w-7 h-7" />
                    </div>
                    <span className="font-bold text-slate-800 text-lg">Scan</span>
                    <span className="text-xs font-medium text-slate-500 mt-1 uppercase tracking-wider group-hover:text-emerald-600 transition-colors">Use Camera</span>
                    
                    {/* Hover Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                  </button>
                  
                  <button 
                     onClick={() => fileInputRef.current?.click()}
                     className="relative overflow-hidden flex flex-col items-center justify-center p-6 bg-white/60 backdrop-blur-sm border border-white/60 rounded-3xl shadow-sm hover:shadow-xl hover:shadow-blue-500/10 hover:border-blue-200 transition-all duration-300 group"
                  >
                    <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-400 text-white rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-blue-500/20 group-hover:scale-110 transition-transform duration-300">
                      <Smartphone className="w-7 h-7" />
                    </div>
                    <span className="font-bold text-slate-800 text-lg">Upload</span>
                    <span className="text-xs font-medium text-slate-500 mt-1 uppercase tracking-wider group-hover:text-blue-600 transition-colors">From Gallery</span>

                    {/* Hover Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* LOADING STATE */}
          {(state === AppState.SEARCHING || state === AppState.SCANNING) && (
             <div className="flex-1 flex items-center justify-center">
               <LoadingSpinner message={loadingMessage} />
             </div>
          )}

          {/* RESULTS STATE */}
          {state === AppState.RESULTS && result && (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 pb-12">
               <button 
                 onClick={resetApp}
                 className="mb-6 flex items-center text-sm font-semibold text-slate-500 hover:text-emerald-600 transition-colors bg-white/50 px-4 py-2 rounded-full w-fit backdrop-blur-sm border border-slate-200/50 hover:bg-white"
               >
                 <ChevronRight className="w-4 h-4 rotate-180 mr-1" />
                 Back to Search
               </button>
               <MedicineCard data={result} onSearch={performSearch} />
            </div>
          )}

          {/* ERROR STATE */}
          {state === AppState.ERROR && (
             <div className="flex-1 flex flex-col items-center justify-center text-center p-6 animate-in fade-in zoom-in duration-300">
               <div className="w-20 h-20 bg-red-50 text-red-500 rounded-3xl flex items-center justify-center mb-6 shadow-xl shadow-red-500/10 border border-red-100">
                 <AlertTriangle className="w-10 h-10" />
               </div>
               
               <h3 className="text-2xl font-bold text-slate-800 mb-2">Search Interrupted</h3>
               
               <div className="bg-white/80 backdrop-blur-md border border-red-100 rounded-2xl p-6 max-w-sm w-full mb-8 shadow-sm">
                  <p className="text-slate-600 font-medium mb-4">{errorMessage || "We couldn't process your request."}</p>
                  
                  <div className="text-left space-y-3">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Suggestions</p>
                    <ul className="space-y-2 text-sm text-slate-500">
                      <li className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-400" />
                        Check your internet connection
                      </li>
                      <li className="flex items-center gap-2">
                         <div className="w-1.5 h-1.5 rounded-full bg-red-400" />
                         Check medicine spelling
                      </li>
                      <li className="flex items-center gap-2">
                         <div className="w-1.5 h-1.5 rounded-full bg-red-400" />
                         Ensure medicine name or handwriting is clear (for scans)
                      </li>
                    </ul>
                  </div>
               </div>

               <button 
                 onClick={resetApp}
                 className="px-8 py-3.5 bg-gradient-to-r from-slate-800 to-slate-900 text-white rounded-xl shadow-lg hover:shadow-xl hover:shadow-slate-500/20 transition-all font-semibold active:scale-95 w-full max-w-xs"
               >
                 Try Again
               </button>
             </div>
          )}

        </main>
      </div>

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        accept="image/*" 
        className="hidden" 
      />
      
      <style>{`
        @keyframes scan {
          0% { top: 10%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 90%; opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default App;