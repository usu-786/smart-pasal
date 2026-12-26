import { Loader2, Mic, MicOff, RotateCcw, Send, Sparkles, Square, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatRs, todayISO } from '../data/i18n';
import type { Customer, Expense, ModuleId, PaymentMethod, Product, ShopData, VoiceLang } from '../types';
import { buildShopContext } from '../utils/shopContext';

interface VoiceAssistantProps {
  open: boolean;
  onClose: () => void;
  data: ShopData;
  onNavigate: (mod: ModuleId) => void;
  onAddCustomer: (c: Omit<Customer, 'id' | 'createdAt'>) => void;
  onAddExpense: (e: Omit<Expense, 'id'>) => void;
  onSaveProduct: (product: Omit<Product, 'id'>, existingId?: string) => void;
  onRecordPayment: (
    partyType: 'customer' | 'supplier',
    partyId: string,
    amount: number,
    method: Exclude<PaymentMethod, 'udhar'>,
    note: string,
  ) => void;
}

type VoicePersona = 'Kore' | 'Zephyr';

interface PendingAction {
  type: 'add_customer' | 'add_expense' | 'add_product' | 'record_udhar_payment';
  customerName?: string;
  customerPhone?: string;
  expenseTitle?: string;
  expenseAmount?: number;
  expenseCategory?: string;
  productName?: string;
  productSellPrice?: number;
  productQty?: number;
  productCategory?: string;
  partyName?: string;
  paymentAmount?: number;
  summary: string;
  lang: VoiceLang;
}

interface Message {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  spokenText?: string;
  lang?: VoiceLang;
  isError?: boolean;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const SUGGESTIONS: Record<VoiceLang, string[]> = {
  ne: [
    'आजको बिक्री कति भयो?',
    'aaja ko sales kati vayo',
    'कति उधारो बाँकी छ?',
    'कम स्टक कुन सामान छ?',
    '५०० बिजुली खर्च राख',
    'मेरो नाफा र व्यापार सुझाव',
  ],
  en: [
    "today's sales",
    'how much udhar?',
    'low stock items',
    'top selling products',
    'add expense tea 150',
    'tips to grow profit',
  ],
  hi: [
    'आज की बिक्री कितनी हुई?',
    'कितना उधार बाकी है?',
    'कम स्टॉक सामान',
    'सबसे ज्यादा बिकने वाला सामान',
    'ग्राहक सीता जोड़ो',
  ],
};

const LOCALE: Record<VoiceLang, string> = {
  en: 'en-US',
  ne: 'ne-NP',
  hi: 'hi-IN',
};

const WELCOME_MSG: Record<VoiceLang, { text: string; spoken: string }> = {
  ne: {
    text: 'नमस्ते! म सीता, तपाईंकी SmartPasal सहायक। आजको बिक्री, स्टक, उधारो, खर्च वा व्यापारिक सुझाव नेपाली वा अंग्रेजीमा सोध्नुहोस्।',
    spoken: 'नमस्ते! म सीता हुँ। तपाईं आजको बिक्री, स्टक, उधारो वा खर्च बारे नेपालीमै सोध्न सक्नुहुन्छ।',
  },
  en: {
    text: 'Namaste! I am Sita, your SmartPasal AI assistant. Ask in Nepali, Romanized Nepali, English, or Hindi about sales, stock, udhar, profit, or record quick entries.',
    spoken: 'Namaste! I am Sita, your SmartPasal assistant. Ask me anything about your sales, stock, or udhar.',
  },
  hi: {
    text: 'नमस्ते! मैं सीता हूँ, आपकी SmartPasal सहायक। बिक्री, स्टॉक, उधार या मुनाफे के बारे में कुछ भी पूछें।',
    spoken: 'नमस्ते! मैं सीता हूँ। आप बिक्री, स्टॉक या उधार के बारे में कुछ भी पूछ सकती हैं।',
  },
};

export function VoiceAssistant({
  open,
  onClose,
  data,
  onNavigate,
  onAddCustomer,
  onAddExpense,
  onSaveProduct,
  onRecordPayment,
}: VoiceAssistantProps) {
  const [voiceLang, setVoiceLang] = useState<VoiceLang>('ne');
  const [voicePersona, setVoicePersona] = useState<VoicePersona>('Kore');
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState('');
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: WELCOME_MSG.ne.text,
      spokenText: WELCOME_MSG.ne.spoken,
      lang: 'ne',
    },
  ]);

  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const ttsCacheRef = useRef<Map<string, string>>(new Map());

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setSpeakingId(null);
    setLoadingAudioId(null);
  };

  useEffect(() => {
    if (!open) {
      stopAudio();
      if (recRef.current) {
        try { recRef.current.stop(); } catch { /* ignore */ }
        setListening(false);
      }
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking, pendingAction]);

  useEffect(() => {
    return () => stopAudio();
  }, []);

  if (!open) return null;

  const playVoice = async (msgId: string, textToSpeak: string, lang: VoiceLang) => {
    const clean = textToSpeak.trim();
    if (!clean) return;
    if (speakingId === msgId) {
      stopAudio();
      return;
    }

    stopAudio();
    setVoiceError('');
    setLoadingAudioId(msgId);

    try {
      const cacheKey = `${voicePersona}:${lang}:${clean}`;
      let audioDataUrl = ttsCacheRef.current.get(cacheKey);

      if (!audioDataUrl) {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: clean,
            lang,
            voice: voicePersona,
          }),
        });
        const payload = (await res.json().catch(() => ({}))) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
        };
        if (!res.ok || !payload.audioBase64) {
          throw new Error(payload.error || 'Could not play voice right now.');
        }
        const mime = payload.mimeType || 'audio/wav';
        audioDataUrl = `data:${mime};base64,${payload.audioBase64}`;
        if (ttsCacheRef.current.size > 20) {
          const oldest = ttsCacheRef.current.keys().next().value;
          if (oldest) ttsCacheRef.current.delete(oldest);
        }
        ttsCacheRef.current.set(cacheKey, audioDataUrl);
      }

      const audio = new Audio(audioDataUrl);
      audioRef.current = audio;
      setLoadingAudioId(null);
      setSpeakingId(msgId);
      audio.onended = () => {
        setSpeakingId(null);
        if (audioRef.current === audio) audioRef.current = null;
      };
      audio.onerror = () => {
        setSpeakingId(null);
        setVoiceError('Audio playback failed on this device.');
        if (audioRef.current === audio) audioRef.current = null;
      };
      await audio.play();
    } catch (err) {
      setLoadingAudioId(null);
      setSpeakingId(null);
      const msg = err instanceof Error ? err.message : 'Voice playback failed.';
      setVoiceError(msg);
    }
  };

  const pushBotReply = (text: string, spokenText: string, lang: VoiceLang, isError = false) => {
    const id = `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setMessages(prev => [...prev, { id, sender: 'bot', text, spokenText, lang, isError }]);
    if (autoSpeak && !isError && spokenText.trim()) {
      void playVoice(id, spokenText, lang);
    }
  };

  const handleCommand = async (raw: string) => {
    const text = raw.trim();
    if (!text || thinking) return;

    stopAudio();
    setVoiceError('');
    setPendingAction(null);
    const userMsg: Message = { id: `u-${Date.now()}`, sender: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setThinking(true);

    try {
      const history = messages.slice(-6).map(m => ({ sender: m.sender, text: m.text }));
      const shopContext = buildShopContext(data);

      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          lang: voiceLang,
          history,
          shopContext,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        reply?: string;
        spokenText?: string;
        detectedLang?: VoiceLang;
        action?: {
          type?: string;
          targetModule?: ModuleId;
          customerName?: string;
          customerPhone?: string;
          expenseTitle?: string;
          expenseAmount?: number;
          expenseCategory?: string;
          productName?: string;
          productSellPrice?: number;
          productQty?: number;
          productCategory?: string;
          partyName?: string;
          paymentAmount?: number;
          summary?: string;
        };
        error?: string;
      };

      if (!res.ok || !payload.reply) {
        throw new Error(payload.error || 'AI Assistant could not respond right now.');
      }

      const detectedLang: VoiceLang =
        payload.detectedLang === 'ne' || payload.detectedLang === 'hi' || payload.detectedLang === 'en'
          ? payload.detectedLang
          : voiceLang;
      setVoiceLang(detectedLang);

      const action = payload.action;
      if (action?.type === 'navigate' && action.targetModule) {
        if (data.modules.includes(action.targetModule)) {
          onNavigate(action.targetModule);
        }
      } else if (action?.type === 'add_customer' && action.customerName?.trim()) {
        setPendingAction({
          type: 'add_customer',
          customerName: action.customerName.trim(),
          customerPhone: action.customerPhone?.trim() || '',
          summary: action.summary || `Add customer "${action.customerName.trim()}"`,
          lang: detectedLang,
        });
      } else if (action?.type === 'add_expense' && action.expenseTitle?.trim() && (Number(action.expenseAmount) || 0) > 0) {
        setPendingAction({
          type: 'add_expense',
          expenseTitle: action.expenseTitle.trim(),
          expenseAmount: Number(action.expenseAmount),
          expenseCategory: action.expenseCategory?.trim() || 'Other',
          summary: action.summary || `Add expense "${action.expenseTitle.trim()}" (${formatRs(Number(action.expenseAmount))})`,
          lang: detectedLang,
        });
      } else if (action?.type === 'add_product' && action.productName?.trim()) {
        setPendingAction({
          type: 'add_product',
          productName: action.productName.trim(),
          productSellPrice: Math.max(0, Number(action.productSellPrice) || 0),
          productQty: Math.max(0, Number(action.productQty) || 0),
          productCategory: action.productCategory?.trim() || 'Grocery',
          summary: action.summary || `Add product "${action.productName.trim()}"`,
          lang: detectedLang,
        });
      } else if (
        action?.type === 'record_udhar_payment' &&
        action.partyName?.trim() &&
        (Number(action.paymentAmount) || 0) > 0
      ) {
        setPendingAction({
          type: 'record_udhar_payment',
          partyName: action.partyName.trim(),
          paymentAmount: Number(action.paymentAmount),
          summary: action.summary || `Record ${formatRs(Number(action.paymentAmount))} received from ${action.partyName.trim()}`,
          lang: detectedLang,
        });
      }

      pushBotReply(payload.reply, payload.spokenText || payload.reply, detectedLang);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong.';
      pushBotReply(msg, '', voiceLang, true);
    } finally {
      setThinking(false);
    }
  };

  const confirmPendingAction = () => {
    if (!pendingAction) return;
    const act = pendingAction;
    setPendingAction(null);

    if (act.type === 'add_customer' && act.customerName) {
      onAddCustomer({ name: act.customerName, phone: act.customerPhone || '', address: '', balance: 0 });
      pushBotReply(
        act.lang === 'ne' ? `"${act.customerName}" लाई ग्राहक सूचीमा थपियो।` : `Added customer "${act.customerName}".`,
        act.lang === 'ne' ? `हस, ${act.customerName} लाई ग्राहक सूचीमा थपेँ।` : `Done, added ${act.customerName} to customers.`,
        act.lang,
      );
      return;
    }

    if (act.type === 'add_expense' && act.expenseTitle && act.expenseAmount) {
      onAddExpense({
        title: act.expenseTitle,
        category: act.expenseCategory || 'Other',
        amount: act.expenseAmount,
        date: todayISO(),
      });
      pushBotReply(
        act.lang === 'ne'
          ? `खर्च "${act.expenseTitle}" (${formatRs(act.expenseAmount)}) सेभ भयो।`
          : `Saved expense "${act.expenseTitle}" (${formatRs(act.expenseAmount)}).`,
        act.lang === 'ne' ? `हस, ${act.expenseTitle} खर्च सेभ गरिदिएँ।` : `Saved ${act.expenseTitle} expense.`,
        act.lang,
      );
      return;
    }

    if (act.type === 'add_product' && act.productName) {
      onSaveProduct({
        name: act.productName,
        sku: `IT-${String(data.products.length + 1).padStart(3, '0')}`,
        barcode: '',
        category: act.productCategory || 'Grocery',
        unit: 'pcs',
        buy: 0,
        sell: act.productSellPrice || 0,
        qty: act.productQty || 0,
        minAlert: data.lowAlertDefault,
        supplier: '',
      });
      pushBotReply(
        act.lang === 'ne' ? `नयाँ सामान "${act.productName}" थपियो।` : `Added product "${act.productName}".`,
        act.lang === 'ne' ? `हस, ${act.productName} सामान सूचीमा थपेँ।` : `Done, added ${act.productName}.`,
        act.lang,
      );
      return;
    }

    if (act.type === 'record_udhar_payment' && act.partyName && act.paymentAmount) {
      const target = data.customers.find(c =>
        c.name.toLowerCase().includes(act.partyName!.toLowerCase()),
      );
      if (!target) {
        pushBotReply(
          act.lang === 'ne'
            ? `"${act.partyName}" नामको ग्राहक भेटिएन।`
            : `Could not find a customer matching "${act.partyName}".`,
          act.lang === 'ne' ? `माफ गर्नुहोला, ${act.partyName} नामको ग्राहक भेटिएन।` : `Sorry, I could not find ${act.partyName}.`,
          act.lang,
        );
        return;
      }
      const amt = Math.min(act.paymentAmount, Math.max(0, target.balance));
      if (amt <= 0) {
        pushBotReply(
          act.lang === 'ne' ? `${target.name} को कुनै उधारो बाँकी छैन।` : `${target.name} has no pending udhar.`,
          act.lang === 'ne' ? `${target.name} को उधारो बाँकी छैन।` : `${target.name} has no pending udhar.`,
          act.lang,
        );
        return;
      }
      onRecordPayment('customer', target.id, amt, 'cash', 'Added via AI Assistant');
      pushBotReply(
        act.lang === 'ne'
          ? `${target.name} बाट ${formatRs(amt)} भुक्तानी दर्ता भयो।`
          : `Recorded ${formatRs(amt)} received from ${target.name}.`,
        act.lang === 'ne' ? `हस, ${target.name} बाट भुक्तानी दर्ता गरिदिएँ।` : `Recorded payment from ${target.name}.`,
        act.lang,
      );
    }
  };

  const toggleMic = () => {
    stopAudio();
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      pushBotReply(
        'Voice recognition is not supported in this browser. You can type in Nepali, Romanized Nepali, English, or Hindi below.',
        '',
        voiceLang,
        true,
      );
      return;
    }
    const rec = new SR();
    rec.lang = LOCALE[voiceLang];
    rec.interimResults = false;
    rec.onresult = event => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) void handleCommand(transcript);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const clearChat = () => {
    stopAudio();
    setPendingAction(null);
    setVoiceError('');
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'bot',
        text: WELCOME_MSG[voiceLang].text,
        spokenText: WELCOME_MSG[voiceLang].spoken,
        lang: voiceLang,
      },
    ]);
  };

  const personaName = voicePersona === 'Kore' ? 'Sita' : 'Maya';

  return (
    <div
      role="dialog"
      aria-label="SmartPasal AI Voice Assistant"
      className="fixed inset-x-2 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] sm:inset-x-auto sm:bottom-4 sm:right-4 z-50 sm:w-[400px] bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#42322B] rounded-2xl shadow-2xl shadow-[#3B261C]/20 flex flex-col max-h-[min(82dvh,580px)] overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3 bg-gradient-to-r from-[#4E3129] to-[#634237] text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative w-9 h-9 rounded-full bg-gradient-to-br from-[#D45058] to-[#8E2228] flex items-center justify-center shrink-0 shadow-sm">
            <Sparkles className="w-4 h-4 text-white" />
            {speakingId && (
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#4E3129] animate-pulse" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold leading-tight truncate">
              {personaName} · SmartPasal AI
            </div>
            <div className="text-[11px] text-[#E6D5C8] truncate">
              {speakingId
                ? (voiceLang === 'ne' ? 'नेपालीमा बोल्दै...' : 'Speaking...')
                : thinking
                ? (voiceLang === 'ne' ? 'सोच्दै छु...' : 'Thinking...')
                : 'Nepali female voice · Live data'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (autoSpeak) stopAudio();
              setAutoSpeak(v => !v);
            }}
            title={autoSpeak ? 'Mute auto voice reply' : 'Enable auto voice reply'}
            aria-label={autoSpeak ? 'Mute auto voice reply' : 'Enable auto voice reply'}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              autoSpeak ? 'bg-white/15 text-white hover:bg-white/25' : 'text-white/60 hover:bg-white/10'
            }`}
          >
            {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={clearChat}
            title="New conversation"
            aria-label="New conversation"
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice assistant"
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Language + Female Voice selector strip */}
      <div className="px-3 py-2 bg-[#FAF3E3] dark:bg-[#221916] border-b border-[#EDE2CC] dark:border-[#3A2C26] flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="inline-flex bg-[#EFE3CA] dark:bg-[#1A1310] rounded-lg p-0.5">
          {(['ne', 'en', 'hi'] as VoiceLang[]).map(l => (
            <button
              key={l}
              type="button"
              onClick={() => setVoiceLang(l)}
              className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer transition-colors ${
                voiceLang === l
                  ? 'bg-[#FFFBF0] dark:bg-[#49322A] text-[#241914] dark:text-[#F7EDE2] shadow-xs'
                  : 'text-[#6B5A4C] dark:text-[#B5A391]'
              }`}
            >
              {l === 'ne' ? 'नेपाली' : l === 'en' ? 'EN' : 'हिन्दी'}
            </button>
          ))}
        </div>
        <div className="inline-flex items-center gap-1 bg-[#EFE3CA] dark:bg-[#1A1310] rounded-lg p-0.5">
          {([
            ['Kore', 'Sita'],
            ['Zephyr', 'Maya'],
          ] as [VoicePersona, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                stopAudio();
                setVoicePersona(id);
              }}
              className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer transition-colors ${
                voicePersona === id
                  ? 'bg-[#9B2930] text-white'
                  : 'text-[#6B5A4C] dark:text-[#B5A391]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {messages.map(m => {
          const isSpeaking = speakingId === m.id;
          const isLoading = loadingAudioId === m.id;
          const speakable = m.sender === 'bot' && !m.isError && Boolean((m.spokenText || m.text).trim());
          return (
            <div key={m.id} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-[#9B2930] text-white rounded-br-sm'
                    : m.isError
                    ? 'bg-[#FCE8E6] dark:bg-[#492224] text-[#8E2228] dark:text-[#F5B0B5] border border-[#EBC7C4] dark:border-[#6A3236] rounded-bl-sm'
                    : 'bg-[#F3E9D6] dark:bg-[#342721] text-[#2B1F19] dark:text-[#F2E5D7] rounded-bl-sm'
                }`}
              >
                {m.text}
              </div>
              {speakable && (
                <button
                  type="button"
                  onClick={() => void playVoice(m.id, m.spokenText || m.text, m.lang || voiceLang)}
                  className="mt-1 ml-1 inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#8E2228] dark:text-[#F2A6AC] hover:underline cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Preparing voice...</span>
                    </>
                  ) : isSpeaking ? (
                    <>
                      <Square className="w-2.5 h-2.5 fill-current" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3 h-3" />
                      <span>{m.lang === 'ne' ? 'सुन्नुहोस्' : m.lang === 'hi' ? 'सुनें' : 'Listen'}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          );
        })}

        {thinking && (
          <div className="flex items-start">
            <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-[#F3E9D6] dark:bg-[#342721] text-[#6B5A4C] dark:text-[#C4B2A0] text-xs inline-flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9B2930]" />
              <span>{voiceLang === 'ne' ? 'हिसाब हेर्दै छु...' : 'Checking your live shop data...'}</span>
            </div>
          </div>
        )}

        {voiceError && (
          <div className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-[11px] text-amber-800 dark:text-amber-200">
            {voiceError}
          </div>
        )}

        {pendingAction && (
          <div className="p-3 rounded-xl border border-amber-300/80 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 space-y-2">
            <p className="text-xs font-semibold text-[#241914] dark:text-[#F7EDE2]">
              {pendingAction.summary}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={confirmPendingAction}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] rounded-lg cursor-pointer"
              >
                {pendingAction.lang === 'ne' ? 'हो, सेभ गर' : 'Yes, confirm'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingAction(null);
                  pushBotReply(
                    pendingAction.lang === 'ne' ? 'रद्द गरियो। केही परिवर्तन भएन।' : 'Cancelled. No changes were made.',
                    pendingAction.lang === 'ne' ? 'हस, रद्द गरिदिएँ।' : 'Cancelled.',
                    pendingAction.lang,
                  );
                }}
                className="px-3 py-1.5 text-xs font-medium border border-[#D9C8AA] dark:border-[#4B3A32] rounded-lg cursor-pointer"
              >
                {pendingAction.lang === 'ne' ? 'रद्द' : 'Cancel'}
              </button>
            </div>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Suggestion Chips */}
      <div className="px-3 py-2 border-t border-[#EDE2CC] dark:border-[#3A2C26] flex gap-1.5 overflow-x-auto no-scrollbar">
        {SUGGESTIONS[voiceLang].map(s => (
          <button
            key={s}
            type="button"
            disabled={thinking}
            onClick={() => void handleCommand(s)}
            className="px-2.5 py-1 text-[11px] bg-[#F3E9D6] dark:bg-[#342721] hover:bg-[#E7D8B9] dark:hover:bg-[#42322B] disabled:opacity-50 text-[#3D2E25] dark:text-[#EFE2D3] rounded-full whitespace-nowrap shrink-0 cursor-pointer"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={e => {
          e.preventDefault();
          void handleCommand(input);
        }}
        className="p-3 bg-[#FAF3E3] dark:bg-[#221916] border-t border-[#E5D7BC] dark:border-[#3D2E28] flex items-center gap-2"
      >
        <button
          type="button"
          onClick={toggleMic}
          disabled={thinking}
          aria-label={listening ? 'Stop listening' : 'Speak in Nepali, English, or Hindi'}
          title={listening ? 'Stop listening' : 'Tap to speak'}
          className={`p-2.5 rounded-full shrink-0 cursor-pointer transition-colors disabled:opacity-50 ${
            listening
              ? 'bg-[#9B2930] text-white animate-pulse'
              : 'bg-[#EFE3CA] dark:bg-[#342721] text-[#3D2E25] dark:text-[#EFE2D3] hover:bg-[#E5D5B4] dark:hover:bg-[#42322B]'
          }`}
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          disabled={thinking}
          placeholder={
            voiceLang === 'ne'
              ? 'नेपाली वा Romanized मा सोध्नुहोस्...'
              : voiceLang === 'hi'
              ? 'बिक्री, स्टॉक या उधार पूछें...'
              : 'Ask about sales, stock, udhar...'
          }
          className="flex-1 min-w-0 px-3.5 py-2 text-xs bg-[#FFFBF0] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-full text-[#241914] dark:text-[#F5EBE0] placeholder:text-[#9A8B7A] focus:outline-none focus:ring-2 focus:ring-[#9B2930]/30"
        />
        <button
          type="submit"
          disabled={thinking || !input.trim()}
          aria-label="Send message"
          className="p-2.5 rounded-full bg-[#9B2930] hover:bg-[#7F1F25] disabled:opacity-45 text-white shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
