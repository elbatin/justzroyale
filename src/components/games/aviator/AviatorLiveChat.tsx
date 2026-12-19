import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../../stores/authStore';

interface ChatMessage {
  id: string;
  username: string;
  avatar: string;
  text: string;
  ts: number;
}

const MOCK_CHAT_SEED: ChatMessage[] = [
  { id: '1', username: 'ProGambler99', avatar: '🎯', text: 'x2.34 kazandım!', ts: Date.now() - 40000 },
  { id: '2', username: 'LuckyStrike', avatar: '⚡', text: 'x5 bekliyorum 🚀', ts: Date.now() - 30000 },
  { id: '3', username: 'AceKing', avatar: '🃏', text: 'Çok erken çektim yine 😅', ts: Date.now() - 20000 },
  { id: '4', username: 'SpinMaster', avatar: '🎡', text: 'x1.8de aldım, güvenli oynadım', ts: Date.now() - 10000 },
  { id: '5', username: 'NightOwl', avatar: '🦉', text: 'x3 bekliyorum bugün', ts: Date.now() - 5000 },
];

const AUTO_MESSAGES = [
  { username: 'DiamondHands', avatar: '💎', texts: ['x2.1 kazandım!', 'Bu tur güzel oldu', 'Tekrar giriyorum'] },
  { username: 'TurboSpin', avatar: '🌀', texts: ['heyecan var!', 'x4 bekliyorum', 'çok erken 😢'] },
  { username: 'GoldRush', avatar: '🏆', texts: ['x1.5 aldım güvenli', 'şansım var bugün', 'x3.7 !!'] },
];

let autoMsgCounter = 0;

export function AviatorLiveChat() {
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<ChatMessage[]>(MOCK_CHAT_SEED);
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const interval = setInterval(() => {
      const src = AUTO_MESSAGES[autoMsgCounter % AUTO_MESSAGES.length]!;
      const text = src.texts[Math.floor(Math.random() * src.texts.length)]!;
      setMessages((prev) => [
        ...prev.slice(-30),
        { id: Date.now().toString(), username: src.username, avatar: src.avatar, text, ts: Date.now() },
      ]);
      autoMsgCounter++;
    }, 5000 + Math.random() * 5000);
    return () => clearInterval(interval);
  }, []);

  const sendMessage = () => {
    if (!input.trim() || !user) return;
    setMessages((prev) => [
      ...prev.slice(-30),
      { id: Date.now().toString(), username: user.username, avatar: user.avatar ?? '🎰', text: input.trim(), ts: Date.now() },
    ]);
    setInput('');
  };

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="flex flex-col h-full bg-[#0D1117] rounded-xl border border-white/10 overflow-hidden">
      <div className="px-3 py-2 border-b border-white/10 text-xs text-gray-400 font-semibold">
        💬 Canlı Sohbet
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5 min-h-0">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-start gap-1.5"
            >
              <span className="text-base shrink-0">{msg.avatar}</span>
              <div className="min-w-0">
                <span className="text-[10px] text-gray-500 mr-1">{msg.username}</span>
                <span className="text-[11px] text-gray-200 break-words">{msg.text}</span>
                <span className="text-[9px] text-gray-600 ml-1">{formatTime(msg.ts)}</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={endRef} />
      </div>
      <div className="border-t border-white/10 p-2 flex gap-1.5">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Mesaj gönder..."
          maxLength={80}
          className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-2 py-1.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[#C9A84C] min-w-0"
        />
        <button
          type="button"
          onClick={sendMessage}
          className="px-2.5 py-1.5 bg-[#C9A84C] text-gray-900 rounded-lg text-xs font-bold hover:bg-[#E5C76B] transition-colors shrink-0"
        >
          →
        </button>
      </div>
    </div>
  );
}

export default AviatorLiveChat;