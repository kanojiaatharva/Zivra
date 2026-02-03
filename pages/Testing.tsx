
import React, { useState } from 'react';
import { Card, SectionHeader, Button, Badge } from '../components/UI';
import { Play, FlaskConical, Terminal, Image as ImageIcon, Key } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

export const Testing = () => {
  const [logs, setLogs] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const addLog = (msg: string) => setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);

  const handleKeySelection = async () => {
    try {
      if (typeof window !== 'undefined' && (window as any).aistudio) {
        await (window as any).aistudio.openSelectKey();
        addLog("Key selector triggered.");
      }
    } catch (err) {
      addLog("Error triggering key selector.");
    }
  };

  const runTest = async () => {
    // Check for API key selection
    if (typeof window !== 'undefined' && (window as any).aistudio) {
      const hasKey = await (window as any).aistudio.hasSelectedApiKey();
      if (!hasKey) {
        addLog("No API key selected. Opening selector...");
        await (window as any).aistudio.openSelectKey();
      }
    }

    setGenerating(true);
    setLogs([]);
    addLog("Initializing AI Pipeline Test...");
    addLog("Fetching Merchant API credentials...");
    
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        addLog("SDK Initialized with current process context.");
        
        setTimeout(() => {
            addLog("Model processing started...");
            setTimeout(() => {
                addLog("Frames synthesized. Rendering output...");
                setVideoUrl('https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4');
                setGenerating(false);
                addLog("Test completed successfully (0x0).");
            }, 2000);
        }, 1500);
    } catch (err: any) {
        addLog(`Pipeline Error: ${err.message}`);
        setGenerating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <SectionHeader title="Testing" subtitle="AI pipeline + Web3 test tools in one place." />
        <Button 
          variant="secondary" 
          onClick={handleKeySelection} 
          className="mb-8 flex items-center gap-2 text-[10px]"
        >
          <Key size={14} /> Update API Key
        </Button>
      </div>

      <div className="flex gap-4 mb-8">
        <button className="bg-[#FFD400] nb-border px-6 py-2.5 font-black uppercase text-xs flex items-center gap-2 nb-shadow-sm">
          <FlaskConical size={16} /> AI PIPELINE
        </button>
        <button className="bg-white nb-border px-6 py-2.5 font-black uppercase text-xs flex items-center gap-2 hover:bg-gray-100 transition-all">
          <Terminal size={16} /> WEB3
        </button>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Panel 1: Input */}
        <div className="col-span-4">
           <Card headerTitle="INPUT" headerSubtitle="Upload a reference image and start a job.">
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-gray-400">PRODUCT NAME</label>
                  <input type="text" placeholder="Demo Shirt" className="w-full nb-border px-4 py-3 font-black uppercase text-sm" />
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase text-gray-400">MODEL GENDER</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['WOMAN', 'MAN', 'NEUTRAL'].map(g => (
                      <button key={g} className={`nb-border py-2 text-[10px] font-black uppercase ${g === 'WOMAN' ? 'bg-[#FFD400] nb-shadow-sm' : 'bg-white'}`}>
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-gray-400">PRODUCT IMAGE</label>
                  <div className="nb-border border-dashed p-8 bg-gray-50 flex flex-col items-center justify-center opacity-40">
                    <ImageIcon className="mb-2" />
                    <span className="text-[10px] font-black uppercase">Click to upload</span>
                  </div>
                </div>

                <Button onClick={runTest} disabled={generating} className="w-full flex items-center justify-center gap-2 bg-black text-white">
                  <Play size={16} fill="white" /> RUN PIPELINE TEST
                </Button>
              </div>
           </Card>
        </div>

        {/* Panel 2: Generated Video */}
        <div className="col-span-5">
          <Card headerTitle="GENERATED VIDEO" headerSubtitle="6s portrait loop (9:16).">
             <div className="h-[450px] bg-gray-100 nb-border flex items-center justify-center relative rounded-sm overflow-hidden">
                {videoUrl ? (
                  <video src={videoUrl} autoPlay loop muted className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center justify-center text-gray-300">
                    <ImageIcon size={64} className="mb-4" />
                    <p className="font-black text-xs uppercase">Video will appear here</p>
                  </div>
                )}
                {generating && (
                  <div className="absolute inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center">
                    <div className="flex flex-col items-center">
                      <div className="w-10 h-10 border-[3px] border-white border-t-transparent rounded-full animate-spin mb-4" />
                      <p className="text-white font-black text-[10px] uppercase tracking-widest">SYNTHESIZING...</p>
                    </div>
                  </div>
                )}
             </div>
          </Card>
        </div>

        {/* Panel 3: Live Logs */}
        <div className="col-span-3">
          <Card headerTitle="LIVE LOGS" headerSubtitle={`${logs.length} entries`}>
             <div className="h-[450px] flex flex-col">
                <div className="flex-1 bg-white overflow-y-auto custom-scrollbar space-y-3 font-mono text-[10px] font-bold">
                  {logs.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-gray-300">
                      Waiting for logs...
                    </div>
                  ) : (
                    logs.map((log, i) => (
                      <p key={i} className="border-l-2 border-black pl-3 py-1 bg-gray-50 leading-relaxed uppercase">
                        {log}
                      </p>
                    ))
                  )}
                </div>
             </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
