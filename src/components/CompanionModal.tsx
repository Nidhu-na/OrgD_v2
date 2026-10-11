import React, { useState, useRef, useEffect } from 'react';
import { useScheduleStore } from '../store/useScheduleStore';
import {
  MessageSquare,
  Mic,
  MicOff,
  Search,
  MapPin,
  Send,
  X,
  Sparkles,
  Loader2,
  ExternalLink,
  ChevronRight,
  Plus
} from 'lucide-react';
import { sound } from '../lib/sound';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const CompanionModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'chat' | 'voice' | 'search' | 'maps'>('chat');
  
  // Chat state
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: "Hello. I'm your OrgD companion. How can I help clarify your day, restructure a busy afternoon, or remove friction?",
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Voice Transcribe state
  const [isRecording, setIsRecording] = useState(false);
  const [transcribedText, setTranscribedText] = useState('');
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Search Grounding state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ text: string; sources: any[] } | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  // Maps Grounding state
  const [mapsQuery, setMapsQuery] = useState('');
  const [mapsResults, setMapsResults] = useState<string | null>(null);
  const [isMapsSearching, setIsMapsSearching] = useState(false);

  const addBlock = useScheduleStore(state => state.addBlock);
  const showToast = useScheduleStore(state => state.showToast);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isChatLoading]);

  if (!isOpen) return null;

  // Handle Chat Submit
  const handleSendMessage = async () => {
    if (!inputText.trim() || isChatLoading) return;
    sound.tap();

    const userMsg = { role: 'user' as const, text: inputText.trim() };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInputText('');
    setIsChatLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: updated }),
      });
      const data = await res.json();
      if (data.text) {
        setMessages([...updated, { role: 'assistant', text: data.text }]);
      }
    } catch {
      showToast('Could not reach assistant.');
    } finally {
      setIsChatLoading(false);
    }
  };

  // Handle Microphone Recording
  const startRecording = async () => {
    try {
      sound.tap();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Data = (reader.result as string).split(',')[1];
          setIsTranscribing(true);
          try {
            const res = await fetch('/api/ai/transcribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                audioBase64: base64Data,
                mimeType: 'audio/webm',
              }),
            });
            const data = await res.json();
            if (data.text) {
              setTranscribedText(data.text);
              sound.focusComplete();
            }
          } catch {
            showToast('Transcription failed.');
          } finally {
            setIsTranscribing(false);
          }
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch {
      showToast('Microphone access denied or unavailable.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      sound.tap();
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  // Handle Search Grounding
  const handleSearch = async () => {
    if (!searchQuery.trim() || isSearching) return;
    sound.tap();
    setIsSearching(true);
    try {
      const res = await fetch('/api/ai/search-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery }),
      });
      const data = await res.json();
      setSearchResults(data);
    } catch {
      showToast('Search grounding request failed.');
    } finally {
      setIsSearching(false);
    }
  };

  // Handle Maps Grounding
  const handleMaps = async () => {
    if (!mapsQuery.trim() || isMapsSearching) return;
    sound.tap();
    setIsMapsSearching(true);
    try {
      const res = await fetch('/api/ai/maps-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: mapsQuery }),
      });
      const data = await res.json();
      setMapsResults(data.text);
    } catch {
      showToast('Maps grounding request failed.');
    } finally {
      setIsMapsSearching(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
      <div className="w-full max-w-lg bg-[#111A29] border border-[#23334A] rounded-t-3xl sm:rounded-3xl h-[85vh] sm:h-[650px] flex flex-col shadow-2xl animate-in slide-in-from-bottom-6">
        
        {/* Header */}
        <div className="p-4 border-b border-[#1E2D44] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-[#4F8CFF]/15 border border-[#4F8CFF]/30 flex items-center justify-center text-[#4F8CFF]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#E6EDF7]">OrgD Intelligence</h3>
              <p className="text-[10px] text-[#7A8699]">Chat, Voice Transcribe, Search & Maps Grounding</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-[#7A8699] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#1E2D44] px-3 bg-[#0D1522]/50 text-xs font-medium">
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex items-center gap-1.5 py-2.5 px-3 border-b-2 transition-colors ${
              activeTab === 'chat'
                ? 'border-[#4F8CFF] text-[#4F8CFF] font-semibold'
                : 'border-transparent text-[#7A8699] hover:text-[#C5D2E6]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat Coach</span>
          </button>

          <button
            onClick={() => setActiveTab('voice')}
            className={`flex items-center gap-1.5 py-2.5 px-3 border-b-2 transition-colors ${
              activeTab === 'voice'
                ? 'border-[#22E3A5] text-[#22E3A5] font-semibold'
                : 'border-transparent text-[#7A8699] hover:text-[#C5D2E6]'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Voice Transcribe</span>
          </button>

          <button
            onClick={() => setActiveTab('search')}
            className={`flex items-center gap-1.5 py-2.5 px-3 border-b-2 transition-colors ${
              activeTab === 'search'
                ? 'border-[#38BDF8] text-[#38BDF8] font-semibold'
                : 'border-transparent text-[#7A8699] hover:text-[#C5D2E6]'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search Info</span>
          </button>

          <button
            onClick={() => setActiveTab('maps')}
            className={`flex items-center gap-1.5 py-2.5 px-3 border-b-2 transition-colors ${
              activeTab === 'maps'
                ? 'border-[#F59E0B] text-[#F59E0B] font-semibold'
                : 'border-transparent text-[#7A8699] hover:text-[#C5D2E6]'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Places & Maps</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          
          {/* TAB 1: Chat Coach */}
          {activeTab === 'chat' && (
            <div className="space-y-3 h-full flex flex-col justify-between">
              <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                {messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-[#4F8CFF] text-white rounded-br-none'
                          : 'bg-[#182335] text-[#D8E3F2] border border-[#23354E] rounded-bl-none'
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                ))}
                {isChatLoading && (
                  <div className="flex items-center gap-2 text-xs text-[#7A8699] p-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4F8CFF]" />
                    <span>Thinking calmly...</span>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Chat Input */}
              <div className="flex items-center gap-2 pt-2 border-t border-[#1E2D44]">
                <input
                  type="text"
                  placeholder="Ask for advice or suggest schedule fixes..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  className="flex-1 bg-[#0B1220] border border-[#22354E] rounded-xl px-3.5 py-2 text-xs text-[#E6EDF7] focus:outline-none focus:border-[#4F8CFF]"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!inputText.trim() || isChatLoading}
                  className="p-2 rounded-xl bg-[#4F8CFF] hover:bg-[#3d7beb] disabled:opacity-40 text-white"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: Voice Transcribe */}
          {activeTab === 'voice' && (
            <div className="space-y-4 py-4 text-center">
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-[#E6EDF7]">Audio Transcription</h4>
                <p className="text-xs text-[#7A8699]">
                  Powered by <span className="font-mono text-[#22E3A5]">gemini-3.5-transcribe</span>. Speak your daily thoughts, priority shifts, or tasks.
                </p>
              </div>

              <div className="py-6 flex flex-col items-center justify-center gap-3">
                {isRecording ? (
                  <button
                    onClick={stopRecording}
                    className="w-20 h-20 rounded-full bg-[#EF4444] text-white flex items-center justify-center animate-pulse shadow-lg shadow-red-500/30"
                  >
                    <MicOff className="w-8 h-8" />
                  </button>
                ) : (
                  <button
                    onClick={startRecording}
                    disabled={isTranscribing}
                    className="w-20 h-20 rounded-full bg-[#22E3A5] text-black flex items-center justify-center hover:scale-105 active:scale-95 transition-transform shadow-lg shadow-[#22E3A5]/25"
                  >
                    <Mic className="w-8 h-8 stroke-[2]" />
                  </button>
                )}

                <span className="text-xs text-[#7A8699] font-medium">
                  {isRecording ? 'Listening... Tap to finish' : isTranscribing ? 'Transcribing audio...' : 'Tap microphone to speak'}
                </span>
              </div>

              {isTranscribing && (
                <div className="flex items-center justify-center gap-2 text-xs text-[#22E3A5]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Converting speech with gemini-3.5-transcribe...</span>
                </div>
              )}

              {transcribedText && (
                <div className="p-4 rounded-2xl bg-[#0B1220] border border-[#23354E] text-left space-y-2">
                  <span className="text-[10px] font-mono text-[#22E3A5] uppercase font-bold tracking-wider">
                    Transcribed Text
                  </span>
                  <p className="text-xs text-[#E6EDF7] leading-relaxed">
                    {transcribedText}
                  </p>
                  <button
                    onClick={() => {
                      addBlock({
                        title: transcribedText.slice(0, 40),
                        category: 'deep_work',
                        startTime: '10:00',
                        endTime: '11:00',
                        durationMinutes: 60,
                        completed: false,
                      });
                      showToast('Added voice note as schedule block.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D2B3F] text-[#4F8CFF] text-xs font-semibold hover:bg-[#273B56]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Block from Transcription</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Search Grounding */}
          {activeTab === 'search' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-[#E6EDF7]">Google Search Grounding</h4>
                <p className="text-xs text-[#7A8699]">
                  Real-time web search facts via <span className="font-mono text-[#38BDF8]">gemini-3.5-flash</span>.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="e.g. Best morning sunlight routine for circadian alignment"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="flex-1 bg-[#0B1220] border border-[#22354E] rounded-xl px-3.5 py-2 text-xs text-[#E6EDF7] focus:outline-none focus:border-[#38BDF8]"
                />
                <button
                  onClick={handleSearch}
                  disabled={!searchQuery.trim() || isSearching}
                  className="p-2 rounded-xl bg-[#38BDF8] hover:bg-[#2db2ee] disabled:opacity-40 text-black font-semibold"
                >
                  {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                </button>
              </div>

              {searchResults && (
                <div className="p-4 rounded-2xl bg-[#0B1220] border border-[#23354E] space-y-3">
                  <div className="text-xs text-[#E6EDF7] leading-relaxed whitespace-pre-wrap">
                    {searchResults.text}
                  </div>

                  {searchResults.sources && searchResults.sources.length > 0 && (
                    <div className="pt-2 border-t border-[#1C2C40] space-y-1">
                      <span className="text-[10px] font-mono text-[#7A8699] uppercase tracking-wider">
                        Grounding Sources
                      </span>
                      <div className="space-y-1">
                        {searchResults.sources.slice(0, 3).map((chunk: any, i: number) => (
                          <div key={i} className="text-[11px] text-[#38BDF8] flex items-center gap-1.5 truncate">
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span className="truncate">{chunk.web?.uri || chunk.web?.title || 'Web Reference'}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: Maps Grounding */}
          {activeTab === 'maps' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-[#E6EDF7]">Google Maps Grounding</h4>
                <p className="text-xs text-[#7A8699]">
                  Ground schedule destinations with Google Maps via <span className="font-mono text-[#F59E0B]">gemini-3.5-flash</span>.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="e.g. Quiet library or study café near downtown with Wi-Fi"
                  value={mapsQuery}
                  onChange={(e) => setMapsQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleMaps()}
                  className="flex-1 bg-[#0B1220] border border-[#22354E] rounded-xl px-3.5 py-2 text-xs text-[#E6EDF7] focus:outline-none focus:border-[#F59E0B]"
                />
                <button
                  onClick={handleMaps}
                  disabled={!mapsQuery.trim() || isMapsSearching}
                  className="p-2 rounded-xl bg-[#F59E0B] hover:bg-[#e09009] disabled:opacity-40 text-black font-semibold"
                >
                  {isMapsSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                </button>
              </div>

              {mapsResults && (
                <div className="p-4 rounded-2xl bg-[#0B1220] border border-[#23354E] text-xs text-[#E6EDF7] leading-relaxed whitespace-pre-wrap">
                  {mapsResults}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
