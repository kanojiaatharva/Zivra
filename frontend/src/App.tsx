import { useState } from 'react'
import { Sparkles, ShoppingBag } from 'lucide-react'

function App() {
  const [prompt, setPrompt] = useState('')
  const [result, setResult] = useState('')
  const [loading, setLoading] = useState(false)

  const handleGenerate = async () => {
    if (!prompt) return;
    setLoading(true);
    setResult('');
    try {
      const res = await fetch('http://localhost:8080/api/jobs/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const data = await res.json();
      if (data.status === 'success') {
        setResult(data.generated_content);
      } else {
        setResult('Error: ' + JSON.stringify(data));
      }
    } catch (e) {
      setResult('Error calling backend: ' + e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-8">
        <div className="text-center">
          <ShoppingBag className="w-16 h-16 mx-auto text-purple-500 mb-4" />
          <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600">
            Merchant Studio
          </h1>
          <p className="text-gray-400 mt-2">AI-Powered Product Description Generator</p>
        </div>

        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-xl">
          <label className="block text-sm font-medium mb-2">Product Name / Idea</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Neon Cyberpunk Sneakers"
              className="flex-1 bg-gray-900 border border-gray-600 rounded-lg px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:outline-none"
            />
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 px-6 py-3 rounded-lg font-bold flex items-center gap-2 transition-all"
            >
              {loading ? 'Thinking...' : <><Sparkles size={20} /> Generate</>}
            </button>
          </div>
        </div>

        {result && (
          <div className="bg-gray-800/50 p-6 rounded-xl border border-gray-700 animate-fade-in">
            <h3 className="text-lg font-semibold text-purple-300 mb-2">Gemini Says:</h3>
            <p className="leading-relaxed whitespace-pre-wrap">{result}</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
