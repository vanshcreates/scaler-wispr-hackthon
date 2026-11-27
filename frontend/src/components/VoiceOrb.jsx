import { AlertCircle, Check, Loader2, Mic, MicOff } from 'lucide-react';
import { motion } from 'motion/react';

const WAVE_BARS = [0.35, 0.72, 0.48, 0.95, 0.62, 0.85, 0.44, 0.76, 0.38];

export function VoiceOrb({ state, onToggleMic, compact = false }) {
  const isListening = state === 'listening';
  const isProcessing = state === 'processing';
  const isCompleted = state === 'completed';
  const isError = state === 'error';

  const orbSize = compact ? 'w-20 h-20' : 'w-28 h-28 sm:w-32 sm:h-32';
  const iconSize = compact ? 26 : 36;

  return (
    <div className="flex flex-col items-center justify-center select-none">
      <div className="relative flex items-center justify-center">
        {isListening && (
          <>
            <motion.span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border-2 border-[#16A34A]/35"
              initial={{ scale: 1, opacity: 0.7 }}
              animate={{ scale: 1.65, opacity: 0 }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
            />
            <motion.span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-[#16A34A]/25"
              initial={{ scale: 1, opacity: 0.6 }}
              animate={{ scale: 2.05, opacity: 0 }}
              transition={{ duration: 1.8, delay: 0.55, repeat: Infinity, ease: 'easeOut' }}
            />
          </>
        )}

        {isProcessing && (
          <motion.span
            aria-hidden="true"
            className="absolute -inset-2 rounded-full border-2 border-dashed border-[#172B4D]/35"
            animate={{ rotate: 360 }}
            transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
          />
        )}

        <motion.button
          type="button"
          onClick={onToggleMic}
          whileTap={{ scale: 0.95 }}
          whileHover={{ scale: 1.03 }}
          aria-label={isListening ? 'Stop listening' : 'Start voice command'}
          className={`relative z-10 ${orbSize} rounded-full flex items-center justify-center shadow-lg transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#172B4D]/25 ${
            isListening
              ? 'bg-[#16A34A] text-white shadow-[#16A34A]/25'
              : isCompleted
                ? 'bg-[#16A34A] text-white shadow-[#16A34A]/20'
                : isError
                  ? 'bg-[#EF4444] text-white shadow-[#EF4444]/20'
                  : 'bg-[#172B4D] text-white hover:bg-[#1E3A66] shadow-[#172B4D]/20'
          }`}
        >
          {isProcessing ? (
            <Loader2 size={iconSize} className="animate-spin" />
          ) : isCompleted ? (
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 20 }}
            >
              <Check size={iconSize} strokeWidth={2.5} />
            </motion.div>
          ) : isError ? (
            <AlertCircle size={iconSize} />
          ) : (
            <Mic size={iconSize} />
          )}
        </motion.button>
      </div>

      {!compact && (
        <div
          className="mt-6 flex items-center justify-center gap-1.5 h-8"
          aria-hidden="true"
        >
          {WAVE_BARS.map((peak, idx) => (
            <motion.span
              key={idx}
              className={`w-1 rounded-full transition-colors ${
                isListening
                  ? 'bg-[#16A34A]'
                  : isProcessing
                    ? 'bg-[#172B4D]/60'
                    : 'bg-[#D6D3C9]'
              }`}
              animate={
                isListening
                  ? {
                      height: ['8px', `${Math.round(peak * 30)}px`, '10px'],
                    }
                  : isProcessing
                    ? {
                        height: ['8px', '16px', '8px'],
                      }
                    : {
                        height: '6px',
                      }
              }
              transition={
                isListening
                  ? {
                      duration: 0.65 + (idx % 3) * 0.14,
                      repeat: Infinity,
                      repeatType: 'reverse',
                      delay: idx * 0.06,
                      ease: 'easeInOut',
                    }
                  : isProcessing
                    ? {
                        duration: 0.8,
                        repeat: Infinity,
                        delay: idx * 0.08,
                      }
                    : { duration: 0.2 }
              }
            />
          ))}
        </div>
      )}

      {compact && isListening && (
        <div className="mt-3 flex items-center gap-1 text-xs font-medium text-[#16A34A]">
          <MicOff size={12} className="hidden" />
          <span>Listening... tap to stop</span>
        </div>
      )}
    </div>
  );
}
