"use client";

import { useState, useEffect, useRef } from "react";
import { Send, Loader2, BookOpen, BrainCircuit, CheckCircle2, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";

interface Step {
  message: string;
  timestamp: string;
}

export default function ChatDashboard() {
  const [query, setQuery] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [steps, setSteps] = useState<string[]>([]);
  const [answer, setAnswer] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isThinking) return;

    setIsThinking(true);
    setSteps([]);
    setAnswer(null);

    try {
      const response = await fetch("http://localhost:3001/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      if (!response.body) return;

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n\n");

        for (const line of lines) {
          if (line.startsWith("event: state")) {
            const data = JSON.parse(line.replace("event: state\ndata: ", ""));
            setSteps(data.steps || []);
            if (data.finalAnswer) {
              setAnswer(data.finalAnswer);
            }
          }
          if (line.startsWith("event: end")) {
            setIsThinking(false);
          }
        }
      }
    } catch (error) {
      console.error("Failed to chat:", error);
      setIsThinking(false);
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [steps, answer]);

  return (
    <div className="flex flex-col h-screen bg-[#fafafa]">
      {/* Header */}
      <header className="flex items-center justify-between px-8 py-4 bg-white border-b border-gray-200">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-primary rounded-lg">
            <BrainCircuit className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Multimodal PDF Research</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="px-3 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-full">
            Agent Online
          </span>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        {/* Left Side: Chat & Results */}
        <div className="flex flex-col flex-1 p-8 overflow-y-auto" ref={scrollRef}>
          <div className="max-w-3xl mx-auto w-full space-y-8">
            
            {/* Answer Display */}
            <AnimatePresence>
              {answer && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-6 bg-white border border-gray-200 rounded-2xl shadow-sm"
                >
                  <div className="flex items-center gap-2 mb-4 text-primary">
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="font-semibold">Synthesized Analysis</span>
                  </div>
                  <div className="prose prose-slate max-w-none">
                    <ReactMarkdown>{answer}</ReactMarkdown>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Thinking Progress */}
            {isThinking && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-muted-foreground animate-pulse">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm font-medium">Agent is thinking...</span>
                </div>
                <div className="space-y-2">
                  {steps.map((step, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-start gap-3 p-3 bg-gray-50 border border-gray-100 rounded-xl"
                    >
                      <div className="mt-1">
                        <ChevronRight className="w-4 h-4 text-primary/60" />
                      </div>
                      <p className="text-sm text-gray-600">{step}</p>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Assets/Metadata Placeholder */}
        <aside className="w-80 bg-white border-l border-gray-200 p-6 overflow-y-auto hidden lg:block">
          <h2 className="flex items-center gap-2 mb-6 text-sm font-semibold uppercase tracking-wider text-gray-500">
            <BookOpen className="w-4 h-4" />
            Retrieved Evidence
          </h2>
          <div className="space-y-4">
            <div className="p-4 border-2 border-dashed border-gray-100 rounded-xl flex flex-col items-center justify-center text-center">
              <p className="text-xs text-gray-400">Pages retrieved from ColPali will appear here during the reasoning loop.</p>
            </div>
          </div>
        </aside>
      </main>

      {/* Input Area */}
      <footer className="p-8 bg-white border-t border-gray-200">
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask Multimodal PDF Research about your document..."
            className="w-full pl-6 pr-16 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
          <button
            type="submit"
            disabled={isThinking || !query.trim()}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-primary text-white rounded-xl disabled:opacity-50 hover:bg-primary/90 transition-colors"
          >
            {isThinking ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </button>
        </form>
      </footer>
    </div>
  );
}
