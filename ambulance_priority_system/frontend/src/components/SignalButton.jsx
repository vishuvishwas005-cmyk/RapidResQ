import { motion } from 'framer-motion'

const statusColors = {
  red: 'bg-signal-red',
  yellow: 'bg-signal-yellow',
  green: 'bg-signal-green',
  green_ambulance: 'bg-emerald-400 ring-2 ring-emerald-600',
}

export default function SignalButton({ signal, onClick, onSetNormal, disabled = false, showDirection = false, compact = false }) {
  const status = signal?.status || 'red'
  const color = statusColors[status] || statusColors.red

  return (
    <div className={`flex items-center gap-2 ${compact ? 'w-auto' : 'w-full'}`}>
      <motion.button
        whileHover={!disabled ? { scale: 1.05 } : {}}
        whileTap={!disabled ? { scale: 0.95 } : {}}
        onClick={() => !disabled && onClick?.(signal)}
        disabled={disabled}
        className={`
          flex items-center gap-2 px-3 py-2 rounded-lg border-2 border-slate-200 flex-1 relative
          ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:border-ambulance-red'}
          ${compact ? 'min-w-[40px] justify-center' : ''}
        `}
      >
        <span className={`w-4 h-4 rounded-full ${color} shrink-0`} />
        {!compact && (
          <div className="flex flex-col items-start leading-tight">
            <span className="font-medium text-slate-700 text-sm line-clamp-1 text-left">{signal?.name || 'Signal'}</span>
            <span className="text-[10px] text-slate-500">{status.replace('_', ' ')}</span>
          </div>
        )}
        {showDirection && signal.approachHeading !== undefined && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">
            <svg
              width="20" height="20" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2"
              className="text-slate-400"
              style={{ transform: `rotate(${signal.approachHeading}deg)` }}
            >
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </div>
        )}
      </motion.button>
      {!compact && (
        <motion.button
          whileHover={!disabled ? { scale: 1.05 } : {}}
          whileTap={!disabled ? { scale: 0.95 } : {}}
          onClick={() => !disabled && onSetNormal?.(signal)}
          disabled={disabled}
          className="px-2 py-1 text-xs font-medium rounded bg-slate-200 text-slate-700 hover:bg-slate-300 disabled:opacity-60 disabled:cursor-not-allowed h-full"
        >
          Normal
        </motion.button>
      )}
    </div>
  )
}
