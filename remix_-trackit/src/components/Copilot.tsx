/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from "react";
import { MessageSquare, Send, X, Bot, Sparkles, AlertCircle, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { SystemDatabase, Employee } from "../types";

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface CopilotProps {
  database: SystemDatabase;
  currentUser: Employee | null;
}

export default function Copilot({ database, currentUser }: CopilotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading, isOpen]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: "msg-" + Date.now(),
      role: 'user',
      text: textToSend,
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue("");
    setIsLoading(true);
    setError(null);

    try {
      // Send message to Express API proxy with full database state and current user
      const apiMessages = [...messages, userMessage].map(m => ({
        role: m.role,
        text: m.text
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: apiMessages,
          databaseContext: database,
          currentUser: currentUser,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to communicate with the AI model.");
      }

      setMessages(prev => [
        ...prev,
        {
          id: "msg-bot-" + Date.now(),
          role: 'model',
          text: data.text,
        }
      ]);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Something went wrong while connecting with Sakha.");
    } finally {
      setIsLoading(false);
    }
  };

  const suggestions = [
    { label: "Who is Sayan Kundu?", text: "Who is Sayan Kundu and what are his job title and salary details?" },
    { label: "Who is present today?", text: "Which employees are present in the system today?" },
    { label: "Are there pending leaves?", text: "Are there any pending leave requests that need HR review?" },
    { label: "Check Rahit's contact", text: "Show me Rahit Das's email, phone, and address." },
    { label: "Tell me about Soham", text: "Give me an overview of Soham Bera's attendance rate and department." }
  ];

  const clearChat = () => {
    setMessages([]);
    setError(null);
  };

  return (
    <>
      {/* Floating Action Button with Breathing Pulse */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 p-4 rounded-full bg-linear-to-br from-primary-orange to-primary-dark text-white shadow-xl hover:scale-110 active:scale-95 transition-all focus:outline-hidden group"
        title="Ask Sakha (AI HR Copilot)"
      >
        <span className="absolute inset-0 rounded-full bg-primary-orange opacity-40 animate-ping group-hover:hidden"></span>
        <div className="relative flex items-center justify-center gap-1">
          <Bot size={26} className="transition-transform group-hover:rotate-12" />
          <span className="hidden md:inline font-semibold text-sm pl-1 pr-2">Ask Sakha AI</span>
        </div>
      </button>

      {/* Floating Chat Container */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="fixed bottom-6 right-6 z-50 w-full max-w-md h-[580px] bg-white rounded-2xl shadow-2xl border border-border-gray flex flex-col overflow-hidden"
          >
            {/* Chat Header */}
            <div className="bg-linear-to-r from-ink to-ink-soft text-white px-5 py-4 flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-linear-to-br from-[#FCC48C] to-[#7EE0D3] flex items-center justify-center text-ink shadow-inner animate-pulse">
                  <Bot size={22} />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg leading-tight flex items-center gap-1.5">
                    Sakha
                    <span className="inline-flex items-center gap-1 text-[11px] font-sans font-semibold px-2 py-0.5 rounded-full bg-teal-dark/50 text-[#7EE0D3]">
                      <Sparkles size={10} /> Live Copilot
                    </span>
                  </h3>
                  <p className="text-xs text-slate-light">Grounded in TrackIt Live Database</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    onClick={clearChat}
                    className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-slate-light hover:text-white"
                    title="Clear Conversation"
                  >
                    <RefreshCw size={15} />
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-slate-light hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Message Body */}
            <div className="flex-1 overflow-y-auto p-4 bg-paper/60 space-y-4">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col justify-center items-center text-center p-6 text-slate-gray space-y-4">
                  <Bot size={54} className="text-primary-orange animate-float" />
                  <div>
                    <h4 className="font-serif text-lg font-bold text-ink">Welcome to Sakha Copilot</h4>
                    <p className="text-xs text-slate-gray max-w-[280px] mt-1.5">
                      Hello {currentUser?.name.split(" ")[0] || "there"}! I'm your interactive AI guide. You can ask me any question about employees, active attendances, leave workflows, or salaries.
                    </p>
                  </div>

                  {/* Suggestion Chips */}
                  <div className="w-full space-y-2 pt-4">
                    <p className="text-[11px] font-bold text-slate-light uppercase tracking-wider text-left">Suggestions</p>
                    <div className="flex flex-wrap gap-2">
                      {suggestions.map((s, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSend(s.text)}
                          className="text-left text-xs bg-white border border-border-gray hover:border-primary-orange hover:text-primary-dark px-3 py-2 rounded-xl transition-all cursor-pointer shadow-2xs hover:shadow-xs"
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map(m => (
                    <div
                      key={m.id}
                      className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
                          m.role === 'user'
                            ? 'bg-linear-to-br from-primary-orange to-primary-dark text-white rounded-br-none'
                            : 'bg-white border border-border-gray text-ink rounded-bl-none'
                        }`}
                      >
                        {m.role === 'model' ? (
                          <div className="prose prose-sm text-ink max-w-none">
                            {m.text.split("\n").map((line, i) => (
                              <p key={i} className={i > 0 ? "mt-1.5" : ""}>
                                {line}
                              </p>
                            ))}
                          </div>
                        ) : (
                          <p>{m.text}</p>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Typing Indicator */}
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="bg-white border border-border-gray rounded-2xl rounded-bl-none px-4 py-3 shadow-xs">
                        <div className="flex gap-1 items-center">
                          <span className="w-2 h-2 rounded-full bg-slate-light animate-bounce"></span>
                          <span className="w-2 h-2 rounded-full bg-slate-light animate-bounce [animation-delay:0.2s]"></span>
                          <span className="w-2 h-2 rounded-full bg-slate-light animate-bounce [animation-delay:0.4s]"></span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Error Alert */}
                  {error && (
                    <div className="bg-coral-tint border border-coral-brand/20 rounded-xl p-3 flex gap-2 items-start text-xs text-red-700 animate-fade-in">
                      <AlertCircle size={16} className="text-coral-brand shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">Connection Error</p>
                        <p>{error}</p>
                      </div>
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>
              )}
            </div>

            {/* Quick Suggestions Strip if messages > 0 */}
            {messages.length > 0 && (
              <div className="bg-white border-t border-border-gray px-3 py-2 flex gap-2 overflow-x-auto whitespace-nowrap scrollbar-none shrink-0">
                {suggestions.slice(0, 3).map((s, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSend(s.text)}
                    disabled={isLoading}
                    className="text-xs bg-paper border border-border-gray hover:border-primary-orange hover:text-primary-dark px-2.5 py-1 rounded-full transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}

            {/* Chat Input Footer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend(inputValue);
              }}
              className="p-3 border-t border-border-gray bg-white flex gap-2 items-center"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ask Sakha something..."
                disabled={isLoading}
                className="flex-1 bg-paper/60 border border-border-gray focus:border-primary-orange focus:ring-1 focus:ring-primary-orange/40 rounded-xl px-4 py-2.5 text-sm transition-all outline-hidden disabled:bg-slate-100 disabled:cursor-not-allowed"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isLoading}
                className="p-2.5 rounded-xl bg-linear-to-br from-primary-orange to-primary-dark text-white shadow-md hover:scale-105 active:scale-95 transition-all focus:outline-hidden disabled:opacity-50 disabled:scale-100 disabled:cursor-not-allowed"
              >
                <Send size={18} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
