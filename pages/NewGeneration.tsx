
import React, { useState, useRef, useEffect } from 'react';
import { Card, Button } from '../components/UI';
import { Upload, ChevronRight, Check, RefreshCw, Sparkles, Key, Info, ExternalLink, AlertTriangle } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { CURRENCY_SYMBOL } from '../constants';
import { useNavigate } from 'react-router-dom';

export const NewGeneration = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Config, 2: Pay, 3: Generating, 4: Results
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [base64Image, setBase64Image] = useState<string | null>(null);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [hasApiKey, setHasApiKey] = useState<boolean>(false);
  
  const [formData, setFormData] = useState({
    name: '',
    category: 'WOMAN',
    gender: 'WOMAN'
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const checkKey = async () => {
      if ((window as any).aistudio) {
        const result = await (window as any).aistudio.hasSelectedApiKey();
        setHasApiKey(result);
      }
    };
    checkKey();
    const interval = setInterval(checkKey, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setBase64Image(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const openKeySelector = async () => {
    if ((window as any).aistudio) {
      await (window as any).aistudio.openSelectKey();
    }
  };

  const startGeneration = async () => {
    if (!base64Image) return;

    if (!hasApiKey) {
      alert("Please select a Paid API Key first.");
      await openKeySelector();
      return;
    }
    
    setStep(3);
    setLoading(true);
    setProgress(10);

    try {
      // Initialize with the latest key from the environment
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Professional fashion editorial: ${formData.gender.toLowerCase()} model wearing this ${formData.category.toLowerCase()} garment. High-end studio lighting, minimalist background. Preserve garment details.`;
      
      const cleanBase64 = base64Image.split(',')[1];
      
      // Generate 4 variations
      const tasks = [1, 2, 3, 4].map(async (v) => {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: {
            parts: [
              { inlineData: { data: cleanBase64, mimeType: 'image/png' } },
              { text: prompt + ` Variation ${v}: slightly different fashion pose.` }
            ]
          },
          config: {
            imageConfig: { aspectRatio: "3:4" }
          }
        });

        const imagePart = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
        if (imagePart?.inlineData?.data) {
          return `data:image/png;base64,${imagePart.inlineData.data}`;
        }
        throw new Error("No image data in response");
      });

      const results: string[] = [];
      for (const task of tasks) {
        const img = await task;
        results.push(img);
        setProgress(prev => Math.min(prev + 22, 98));
      }

      setGeneratedImages(results);
      setProgress(100);
      setStep(4);
    } catch (error: any) {
      console.error("AI Generation Error:", error);
      
      const isBillingError = error.message?.includes("billing") || 
                            error.message?.includes("quota") || 
                            error.message?.includes("Requested entity was not found");

      if (isBillingError) {
        alert("BILLING REQUIRED: Image generation requires an API key from a Google Cloud project with an active billing account. Please select a paid-tier key.");
        await openKeySelector();
      } else {
        alert("Generation failed: " + (error.message || "Unknown error. Check console for details."));
      }
      setStep(1);
    } finally {
      setLoading(false);
    }
  };

  const saveToCatalog = (imageUrl: string) => {
    const newProduct = {
      id: `PROD-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
      name: formData.name,
      category: formData.category,
      gender: formData.gender,
      published: true,
      imageUrl: imageUrl,
      cost: 1499,
      createdAt: new Date().toISOString()
    };

    const existing = JSON.parse(localStorage.getItem('arc_local_products') || '[]');
    localStorage.setItem('arc_local_products', JSON.stringify([newProduct, ...existing]));
    
    alert("Variation saved to your product catalog!");
    navigate('/products');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-12">
      {/* Stepper */}
      <div className="flex border-[4px] border-black rounded-sm overflow-hidden bg-white">
        <div className={`flex-1 flex items-center gap-4 px-8 py-4 border-r-[4px] border-black transition-colors ${step === 1 ? 'bg-[#FFD400]' : 'opacity-50'}`}>
          <div className="w-8 h-8 rounded-full nb-border bg-white flex items-center justify-center font-black">1</div>
          <span className="font-black text-sm uppercase tracking-tighter">CONFIG</span>
        </div>
        <div className={`flex-1 flex items-center gap-4 px-8 py-4 border-r-[4px] border-black transition-colors ${step === 2 ? 'bg-[#FFD400]' : 'opacity-50'}`}>
          <div className="w-8 h-8 rounded-full nb-border bg-white flex items-center justify-center font-black">2</div>
          <span className="font-black text-sm uppercase tracking-tighter">AUTHORIZE</span>
        </div>
        <div className={`flex-1 flex items-center gap-4 px-8 py-4 transition-colors ${step >= 3 ? 'bg-[#FFD400]' : 'opacity-50'}`}>
          <div className="w-8 h-8 rounded-full nb-border bg-white flex items-center justify-center font-black">{step === 4 ? <Check size={16} /> : 3}</div>
          <span className="font-black text-sm uppercase tracking-tighter">{step === 4 ? 'FINISHED' : 'GENERATE'}</span>
        </div>
      </div>

      {step === 1 && (
        <div className="space-y-10 animate-in fade-in">
          {/* API Setup Banner */}
          {!hasApiKey && (
            <div className="bg-red-50 border-[3px] border-red-400 p-6 rounded-md flex items-center justify-between">
              <div className="flex items-center gap-4">
                <AlertTriangle className="text-red-500" size={32} />
                <div>
                  <h4 className="font-black uppercase text-sm text-red-700">Paid API Key Required</h4>
                  <p className="text-[10px] font-bold text-red-600 uppercase">You must select a key from a project with billing enabled to generate images.</p>
                </div>
              </div>
              <Button variant="secondary" className="bg-white border-red-400 text-red-700 hover:bg-red-100" onClick={openKeySelector}>
                SELECT PAID KEY
              </Button>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label className="text-[11px] font-black uppercase text-gray-500">PRODUCT NAME</label>
            <div className="bg-white nb-border rounded-sm">
              <input 
                type="text" 
                placeholder="E.G. ARC SIGNATURE HOODIE" 
                className="w-full bg-transparent px-5 py-4 font-black uppercase text-xl focus:outline-none"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-10">
            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-[11px] font-black uppercase text-gray-500">CATEGORY</label>
                <div className="flex gap-3">
                  {['WOMAN', 'MAN', 'KIDS'].map(cat => (
                    <button 
                      key={cat}
                      onClick={() => setFormData({...formData, category: cat})}
                      className={`nb-border px-8 py-2.5 font-black uppercase text-xs transition-all ${formData.category === cat ? 'bg-[#FFD400] nb-shadow-sm' : 'bg-white hover:bg-gray-100'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[11px] font-black uppercase text-gray-500">MODEL GENDER</label>
                <div className="flex gap-3">
                  {['WOMAN', 'MAN', 'NEUTRAL'].map(gen => (
                    <button 
                      key={gen}
                      onClick={() => setFormData({...formData, gender: gen})}
                      className={`nb-border px-8 py-2.5 font-black uppercase text-xs transition-all ${formData.gender === gen ? 'bg-[#FFD400] nb-shadow-sm' : 'bg-white hover:bg-gray-100'}`}
                    >
                      {gen}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white nb-border p-5 space-y-3">
                <p className="text-[10px] font-black uppercase text-gray-400 flex items-center gap-2">
                  <Info size={14} /> Requirement Info
                </p>
                <p className="text-[11px] font-bold leading-relaxed uppercase">
                  Image models require <span className="text-red-500">billing enabled</span> on your Google Cloud Project.
                </p>
                <a 
                  href="https://ai.google.dev/gemini-api/docs/billing" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-[10px] font-black text-blue-600 hover:underline"
                >
                  VIEW BILLING DOCS <ExternalLink size={12} />
                </a>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-[11px] font-black uppercase text-gray-500">UPLOAD GARMENT</label>
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="nb-border border-dashed p-10 bg-white h-full min-h-[260px] flex flex-col items-center justify-center cursor-pointer hover:bg-yellow-50 transition-colors group relative overflow-hidden"
              >
                {base64Image ? (
                  <img src={base64Image} className="absolute inset-0 w-full h-full object-contain p-4" alt="garment" />
                ) : (
                  <>
                    <Upload size={32} className="text-gray-300 group-hover:text-black mb-4" />
                    <p className="font-black text-[11px] uppercase tracking-tighter text-center px-4">Click to upload image</p>
                  </>
                )}
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
              </div>
            </div>
          </div>

          <div className="pt-8 flex justify-end">
             <Button 
                className="px-12 py-4 flex items-center gap-3" 
                disabled={!formData.name || !base64Image}
                onClick={() => setStep(2)}
              >
                GO TO PAYMENT <ChevronRight size={18} strokeWidth={3} />
             </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <Card headerTitle="SETTLEMENT SUMMARY" className="max-w-2xl mx-auto nb-shadow animate-in zoom-in">
          <div className="space-y-6">
            <div className="flex justify-between items-center py-4 border-b-2 border-black border-dashed">
              <span className="font-black text-sm uppercase italic">Neural Render (4 Variations)</span>
              <span className="font-black">{CURRENCY_SYMBOL} 399.00</span>
            </div>
            <div className="flex justify-between items-center py-4 border-b-2 border-black border-dashed">
              <span className="font-black text-sm uppercase italic">Persistence Fee</span>
              <span className="font-black">{CURRENCY_SYMBOL} 50.00</span>
            </div>
            <div className="flex justify-between items-center py-6">
              <span className="font-black text-xl uppercase">Total Service Charge</span>
              <span className="font-black text-2xl text-[#FFD400] drop-shadow-[2px_2px_0px_#000]">{CURRENCY_SYMBOL} 449.00</span>
            </div>
            
            <div className="flex flex-col gap-4">
              <Button className="w-full py-5 text-lg" onClick={startGeneration}>AUTHORIZE & GENERATE</Button>
              <Button variant="secondary" onClick={() => setStep(1)}>BACK</Button>
            </div>
          </div>
        </Card>
      )}

      {step === 3 && (
        <div className="text-center space-y-8 py-20">
          <div className="relative inline-block">
             <div className="w-32 h-32 border-[8px] border-black rounded-full border-t-[#FFD400] animate-spin"></div>
             <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-black" size={40} />
          </div>
          <div className="space-y-4">
            <h2 className="text-3xl font-black uppercase italic tracking-tighter">Running Generative Engine...</h2>
            <p className="text-sm font-bold text-gray-500 uppercase">Consulting Gemini 2.5 Flash for high-fidelity try-ons.</p>
          </div>
          <div className="max-w-md mx-auto h-8 nb-border bg-white rounded-full overflow-hidden relative">
             <div className="absolute inset-y-0 left-0 bg-[#FFD400] transition-all duration-500" style={{ width: `${progress}%` }}></div>
             <div className="absolute inset-0 flex items-center justify-center text-[11px] font-black uppercase">{progress}% SYNCED</div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-6">
          <div className="flex justify-between items-end bg-white nb-border p-6 rounded-md">
            <div>
              <h2 className="text-3xl font-black uppercase tracking-tighter mb-1">Assets Ready</h2>
              <p className="text-[10px] font-black text-gray-400 uppercase">Neural Pipeline successfully completed.</p>
            </div>
            <Button variant="secondary" className="flex items-center gap-2" onClick={() => setStep(1)}>
              <RefreshCw size={16} /> NEW PRODUCT
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {generatedImages.map((img, i) => (
              <div key={i} className="flex flex-col gap-4 group">
                <div className="nb-card p-0 overflow-hidden relative aspect-[3/4] bg-gray-50">
                  <img src={img} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt={`variation-${i}`} />
                  <div className="absolute top-4 right-4 bg-black text-[#FFD400] nb-border px-3 py-1 font-black text-[10px] uppercase">
                    VAR_{i+1}
                  </div>
                </div>
                <Button className="w-full text-[10px]" onClick={() => saveToCatalog(img)}>PUBLISH VARIATION</Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
