import {
  Check,
  CheckCircle2,
  Edit3,
  Mic,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { VoiceOrb } from '../components/VoiceOrb.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { VOICE_PRESETS } from '../data/mockData.js';
import { formatINR } from '../utils/format.js';
import { parseVoiceCommand } from '../utils/voiceParser.js';

const LANGUAGES = ['Hinglish', 'Hindi', 'Punjabi', 'English'];

const STATE_LABELS = {
  ready: 'Ready to listen',
  listening: 'Listening to your command...',
  processing: 'Processing command...',
  confirm: 'Confirmation required',
  completed: 'Transaction completed',
  error: 'Could not recognize command',
};

export function VoiceAssistantView() {
  const {
    customers,
    products,
    language,
    setLanguage,
    recordSaleOrUdhaar,
    recordPayment,
    adjustStock,
    canUndo,
    undoLastAction,
  } = useStore();

  const [voiceState, setVoiceState] = useState('ready');
  const [transcript, setTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [assistantReply, setAssistantReply] = useState(
    'Tap the microphone or pick a sample phrase to record a sale, udhaar, payment, or restock.'
  );
  const [parsedIntent, setParsedIntent] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [successSummary, setSuccessSummary] = useState('');

  const timersRef = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const evaluateTranscript = (text) => {
    const result = parseVoiceCommand(text, customers, products, language);
    if (result.ok) {
      setParsedIntent(result.intent);
      setAssistantReply(result.intent.assistantReply);
      setVoiceState('confirm');
    } else {
      setParsedIntent(null);
      setAssistantReply(result.errorMessage);
      setVoiceState('error');
    }
  };

  const runSimulatedCapture = (phrase) => {
    clearTimers();
    setIsEditing(false);
    setParsedIntent(null);
    setSuccessSummary('');
    setVoiceState('listening');
    setTranscript('');
    setAssistantReply('Listening...');

    const words = phrase.trim().split(/\s+/);
    let idx = 0;

    const stepWord = () => {
      idx += 1;
      setTranscript(words.slice(0, idx).join(' '));
      if (idx < words.length) {
        const t = window.setTimeout(stepWord, 120);
        timersRef.current.push(t);
      } else {
        const tProc = window.setTimeout(() => {
          setVoiceState('processing');
          setAssistantReply('Understanding customer, items, and payment mode...');
          const tDone = window.setTimeout(() => {
            evaluateTranscript(phrase);
          }, 650);
          timersRef.current.push(tDone);
        }, 320);
        timersRef.current.push(tProc);
      }
    };

    const tStart = window.setTimeout(stepWord, 180);
    timersRef.current.push(tStart);
  };

  const handleToggleMic = () => {
    if (voiceState === 'listening') {
      clearTimers();
      if (transcript.trim()) {
        setVoiceState('processing');
        const t = window.setTimeout(() => evaluateTranscript(transcript), 450);
        timersRef.current.push(t);
      } else {
        setVoiceState('ready');
      }
      return;
    }

    const matchingPreset =
      VOICE_PRESETS.find((p) => p.language === language) ?? VOICE_PRESETS[0];

    const SpeechRec =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        let gotResult = false;
        const recognition = new SpeechRec();
        recognition.lang =
          language === 'Hindi'
            ? 'hi-IN'
            : language === 'Punjabi'
              ? 'pa-IN'
              : 'en-IN';
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        setVoiceState('listening');
        setTranscript('');
        setParsedIntent(null);
        setSuccessSummary('');
        setAssistantReply('Speak your command clearly...');

        recognition.onresult = (event) => {
          gotResult = true;
          const spoken = Array.from(event.results)
            .map((r) => r[0].transcript)
            .join(' ');
          setTranscript(spoken);
          if (event.results[0].isFinal) {
            setVoiceState('processing');
            window.setTimeout(() => evaluateTranscript(spoken), 450);
          }
        };

        recognition.onerror = () => {
          if (!gotResult) {
            runSimulatedCapture(matchingPreset.transcript);
          }
        };

        recognition.onend = () => {
          if (!gotResult) {
            runSimulatedCapture(matchingPreset.transcript);
          }
        };

        recognition.start();
        return;
      } catch {
        // Fallback to simulated capture
      }
    }

    runSimulatedCapture(matchingPreset.transcript);
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    const text = manualInput.trim();
    setManualInput('');
    clearTimers();
    setTranscript(text);
    setParsedIntent(null);
    setSuccessSummary('');
    setVoiceState('processing');
    setAssistantReply('Processing command...');
    const t = window.setTimeout(() => {
      evaluateTranscript(text);
    }, 500);
    timersRef.current.push(t);
  };

  const handleConfirm = () => {
    if (!parsedIntent) return;
    if (parsedIntent.kind === 'sale') {
      const cust = customers.find((c) => c.id === parsedIntent.customerId);
      recordSaleOrUdhaar({
        customerId: parsedIntent.customerId,
        customerName: parsedIntent.customerName,
        items: parsedIntent.items,
        paymentMethod: parsedIntent.paymentMethod,
        source: 'Voice',
        transcript,
      });
      const newBalance =
        parsedIntent.paymentMethod === 'Udhaar' && cust
          ? cust.outstandingBalance + parsedIntent.totalAmount
          : cust?.outstandingBalance ?? 0;
      setSuccessSummary(
        parsedIntent.paymentMethod === 'Udhaar'
          ? `${formatINR(parsedIntent.totalAmount)} added to ${parsedIntent.customerName}'s Udhaar. Updated balance: ${formatINR(newBalance)}.`
          : `${parsedIntent.paymentMethod} sale of ${formatINR(parsedIntent.totalAmount)} recorded for ${parsedIntent.customerName}.`
      );
    } else if (parsedIntent.kind === 'payment') {
      const cust = customers.find((c) => c.id === parsedIntent.customerId);
      recordPayment({
        customerId: parsedIntent.customerId,
        amount: parsedIntent.amount,
        paymentMode: parsedIntent.paymentMode,
        note: `Voice entry: "${transcript}"`,
      });
      const newBalance = Math.max(
        0,
        (cust?.outstandingBalance ?? 0) - parsedIntent.amount
      );
      setSuccessSummary(
        `Received ${formatINR(parsedIntent.amount)} (${parsedIntent.paymentMode}) from ${parsedIntent.customerName}. Remaining balance: ${formatINR(newBalance)}.`
      );
    } else if (parsedIntent.kind === 'restock') {
      const prod = products.find((p) => p.id === parsedIntent.productId);
      adjustStock(parsedIntent.productId, parsedIntent.quantity, 'Voice restock');
      setSuccessSummary(
        `Added ${parsedIntent.quantity} ${parsedIntent.unit} to ${parsedIntent.productName}. New stock: ${(prod?.stock ?? 0) + parsedIntent.quantity} ${parsedIntent.unit}.`
      );
    }

    setVoiceState('completed');
    setIsEditing(false);
    setAssistantReply('Saved to your VaniKhata ledger and inventory.');
  };

  const handleReset = () => {
    clearTimers();
    setVoiceState('ready');
    setTranscript('');
    setParsedIntent(null);
    setIsEditing(false);
    setSuccessSummary('');
    setAssistantReply(
      'Tap the microphone or pick a sample phrase to record a sale, udhaar, payment, or restock.'
    );
  };

  const updateSaleItemQty = (productId, newQty) => {
    if (!parsedIntent || parsedIntent.kind !== 'sale') return;
    const safeQty = Math.max(0.5, newQty);
    const updatedItems = parsedIntent.items.map((item) =>
      item.productId === productId
        ? { ...item, quantity: safeQty, total: Math.round(safeQty * item.unitPrice) }
        : item
    );
    setParsedIntent({
      ...parsedIntent,
      items: updatedItems,
      totalAmount: updatedItems.reduce((s, i) => s + i.total, 0),
    });
  };

  const removeSaleItem = (productId) => {
    if (!parsedIntent || parsedIntent.kind !== 'sale') return;
    const updatedItems = parsedIntent.items.filter((i) => i.productId !== productId);
    if (updatedItems.length === 0) {
      handleReset();
      return;
    }
    setParsedIntent({
      ...parsedIntent,
      items: updatedItems,
      totalAmount: updatedItems.reduce((s, i) => s + i.total, 0),
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#172B4D] text-white flex items-center justify-center shrink-0">
            <Volume2 size={18} />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-[#172B4D]">
              VaniKhata Voice Assistant
            </h1>
            <p className="text-xs text-[#64748B]">
              Speak naturally in Hindi, Punjabi, Hinglish, or English
            </p>
          </div>
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-[#F8F7F2] border border-[#ECEAE2] rounded-xl self-start sm:self-auto"
          role="group"
          aria-label="Voice recognition language"
        >
          {LANGUAGES.map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLanguage(lang)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                language === lang
                  ? 'bg-[#172B4D] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#172B4D]'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-6 sm:p-10">
        <div className="flex flex-col items-center text-center">
          <div className="mb-6">
            <span
              className={`text-xs font-bold tracking-wide ${
                voiceState === 'listening'
                  ? 'text-[#16A34A]'
                  : voiceState === 'error'
                    ? 'text-[#EF4444]'
                    : voiceState === 'completed'
                      ? 'text-[#16A34A]'
                      : 'text-[#475569]'
              }`}
            >
              {STATE_LABELS[voiceState]} · {language}
            </span>
          </div>

          <VoiceOrb state={voiceState} onToggleMic={handleToggleMic} />

          <p className="mt-4 text-xs text-[#64748B]">
            {voiceState === 'listening'
              ? 'Tap microphone to finish speaking'
              : 'Tap microphone to start voice command'}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#F8F7F2] border border-[#ECEAE2] p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#64748B]">
                Live Transcription
              </span>
              {transcript && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-medium text-[#64748B] hover:text-[#172B4D]"
                >
                  Clear
                </button>
              )}
            </div>
            <p className="text-base sm:text-lg font-semibold text-[#172B4D] min-h-[56px] leading-snug">
              {transcript ? (
                <>
                  &ldquo;{transcript}&rdquo;
                  {voiceState === 'listening' && (
                    <span className="inline-block w-0.5 h-5 bg-[#16A34A] ml-1 align-middle animate-pulse" />
                  )}
                </>
              ) : (
                <span className="text-[#94A3B8] font-normal text-sm">
                  Example: &ldquo;Sharma ji ko do kilo aata aur ek packet doodh udhaar pe de do.&rdquo;
                </span>
              )}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F8F7F2] border border-[#ECEAE2] p-5">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={14} className="text-[#16A34A]" />
              <span className="text-xs font-semibold text-[#64748B]">
                VaniKhata Assistant
              </span>
            </div>
            <p className="text-sm sm:text-base font-medium text-[#172B4D] min-h-[56px] leading-relaxed">
              {assistantReply}
            </p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {voiceState === 'confirm' && parsedIntent && (
            <motion.div
              key="confirm-card"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="mt-6 rounded-2xl border border-[#172B4D]/20 bg-white shadow-sm overflow-hidden"
            >
              <div className="px-6 py-4 bg-[#F8F7F2] border-b border-[#ECEAE2] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-[#64748B]">
                    Transaction Preview
                  </span>
                  <h2 className="text-lg font-extrabold text-[#172B4D]">
                    {parsedIntent.kind === 'sale'
                      ? parsedIntent.customerName
                      : parsedIntent.kind === 'payment'
                        ? `Payment from ${parsedIntent.customerName}`
                        : `Restock · ${parsedIntent.productName}`}
                  </h2>
                </div>

                {parsedIntent.kind === 'sale' && (
                  <div className="text-right">
                    <div className="text-xs text-[#64748B]">Payment Mode</div>
                    <div
                      className={`text-sm font-bold ${
                        parsedIntent.paymentMethod === 'Udhaar'
                          ? 'text-[#EF4444]'
                          : 'text-[#16A34A]'
                      }`}
                    >
                      {parsedIntent.paymentMethod}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 space-y-4">
                {parsedIntent.kind === 'sale' && (
                  <>
                    {isEditing && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 border-b border-[#ECEAE2]">
                        <div>
                          <label className="block text-xs font-semibold text-[#475569] mb-1">
                            Customer
                          </label>
                          <select
                            value={parsedIntent.customerId ?? ''}
                            onChange={(e) => {
                              const cid = e.target.value || null;
                              const c = customers.find((x) => x.id === cid);
                              setParsedIntent({
                                ...parsedIntent,
                                customerId: cid,
                                customerName: c ? c.name : 'Walk-in Customer',
                              });
                            }}
                            className="w-full rounded-xl border border-[#DFDDD4] px-3 py-2 text-sm text-[#172B4D]"
                          >
                            <option value="">Walk-in Customer</option>
                            {customers.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#475569] mb-1">
                            Payment Mode
                          </label>
                          <select
                            value={parsedIntent.paymentMethod}
                            onChange={(e) =>
                              setParsedIntent({
                                ...parsedIntent,
                                paymentMethod: e.target.value,
                              })
                            }
                            className="w-full rounded-xl border border-[#DFDDD4] px-3 py-2 text-sm text-[#172B4D]"
                          >
                            <option value="Udhaar">Udhaar</option>
                            <option value="Cash">Cash</option>
                            <option value="UPI">UPI</option>
                          </select>
                        </div>
                      </div>
                    )}

                    <div className="divide-y divide-[#ECEAE2]">
                      {parsedIntent.items.map((item) => (
                        <div
                          key={item.productId}
                          className="py-3 flex items-center justify-between gap-4 text-sm"
                        >
                          <div>
                            <div className="font-semibold text-[#172B4D]">
                              {item.name}
                            </div>
                            <div className="text-xs text-[#64748B] tabular-nums">
                              {formatINR(item.unitPrice)} / {item.unit}
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            {isEditing ? (
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min={0.5}
                                  step={0.5}
                                  value={item.quantity}
                                  onChange={(e) =>
                                    updateSaleItemQty(
                                      item.productId,
                                      Number(e.target.value)
                                    )
                                  }
                                  className="w-16 rounded-lg border border-[#DFDDD4] px-2 py-1 text-sm text-center tabular-nums"
                                />
                                <span className="text-xs text-[#64748B]">
                                  {item.unit}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => removeSaleItem(item.productId)}
                                  className="p-1 text-[#94A3B8] hover:text-[#EF4444]"
                                  aria-label="Remove item"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            ) : (
                              <span className="text-sm text-[#475569] tabular-nums">
                                {item.quantity} {item.unit}
                              </span>
                            )}
                            <span className="font-bold text-[#172B4D] tabular-nums min-w-[64px] text-right">
                              {formatINR(item.total)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-[#ECEAE2] flex items-center justify-between">
                      <span className="text-sm font-bold text-[#475569]">
                        Total Amount
                      </span>
                      <span className="text-2xl font-extrabold text-[#172B4D] tabular-nums">
                        {formatINR(parsedIntent.totalAmount)}
                      </span>
                    </div>
                  </>
                )}

                {parsedIntent.kind === 'payment' && (
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <div className="text-sm font-semibold text-[#172B4D]">
                        Payment Recovery ({parsedIntent.paymentMode})
                      </div>
                      <div className="text-xs text-[#64748B] mt-0.5">
                        Deducts from {parsedIntent.customerName}&apos;s pending Udhaar
                      </div>
                    </div>
                    <div className="text-2xl font-extrabold text-[#16A34A] tabular-nums">
                      {formatINR(parsedIntent.amount)}
                    </div>
                  </div>
                )}

                {parsedIntent.kind === 'restock' && (
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <div className="text-sm font-semibold text-[#172B4D]">
                        Add Inventory Stock
                      </div>
                      <div className="text-xs text-[#64748B] mt-0.5">
                        Updates available shelf count immediately
                      </div>
                    </div>
                    <div className="text-xl font-extrabold text-[#172B4D] tabular-nums">
                      +{parsedIntent.quantity} {parsedIntent.unit}
                    </div>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#DFDDD4] text-sm font-semibold text-[#475569] hover:bg-[#F8F7F2]"
                  >
                    <X size={15} />
                    Cancel
                  </button>
                  {parsedIntent.kind === 'sale' && (
                    <button
                      type="button"
                      onClick={() => setIsEditing((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#DFDDD4] text-sm font-semibold text-[#172B4D] hover:bg-[#F8F7F2]"
                    >
                      <Edit3 size={15} />
                      {isEditing ? 'Done Editing' : 'Edit'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D] shadow-sm transition-colors"
                  >
                    <Check size={16} />
                    Confirm Transaction
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {voiceState === 'completed' && (
            <motion.div
              key="success-card"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="mt-6 rounded-2xl border border-[#BBF7D0] bg-[#DCFCE7]/55 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <CheckCircle2
                  size={24}
                  className="text-[#16A34A] shrink-0 mt-0.5"
                />
                <div>
                  <h3 className="text-base font-bold text-[#172B4D]">
                    Saved Successfully
                  </h3>
                  <p className="text-sm text-[#1E3A2F] mt-0.5">{successSummary}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                {canUndo && (
                  <button
                    type="button"
                    onClick={() => {
                      undoLastAction();
                      handleReset();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DFDDD4] text-xs font-semibold text-[#172B4D] hover:bg-[#F8F7F2]"
                  >
                    <RotateCcw size={14} />
                    Undo
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#1E3A66]"
                >
                  <Mic size={14} />
                  New Command
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleManualSubmit} className="mt-6 pt-6 border-t border-[#ECEAE2]">
          <label
            htmlFor="voice-manual-input"
            className="block text-xs font-semibold text-[#64748B] mb-2"
          >
            Or type / test any Hindi, Punjabi, or Hinglish command directly
          </label>
          <div className="flex items-center gap-2">
            <input
              id="voice-manual-input"
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder='e.g. "Verma Aunty ko 2 kg chawal aur 1 litre tel udhaar de do"'
              className="flex-1 rounded-xl border border-[#DFDDD4] bg-white px-4 py-2.5 text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/20"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#1E3A66] transition-colors shrink-0"
            >
              <Send size={15} />
              Run
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white border border-[#E6E4DC] rounded-2xl p-6">
        <div className="mb-3">
          <h2 className="text-sm font-bold text-[#172B4D]">
            Sample Voice Commands (Tap to Simulate)
          </h2>
          <p className="text-xs text-[#64748B]">
            Click any command below to watch live transcription and automatic bill parsing
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {VOICE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setLanguage(preset.language);
                runSimulatedCapture(preset.transcript);
              }}
              className="text-left p-4 rounded-xl border border-[#ECEAE2] bg-[#F8F7F2]/60 hover:bg-[#F8F7F2] hover:border-[#CBC7B8] transition-colors"
            >
              <div className="text-xs font-semibold text-[#64748B]">
                {preset.language} · {preset.label}
              </div>
              <div className="text-sm font-semibold text-[#172B4D] mt-1">
                &ldquo;{preset.transcript}&rdquo;
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
