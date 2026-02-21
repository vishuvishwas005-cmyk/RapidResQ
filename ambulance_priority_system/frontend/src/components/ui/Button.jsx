import { motion } from 'framer-motion'

export default function Button({ children, variant = 'primary', className = '', ...props }) {
  const base = 'px-4 py-2 rounded-lg font-semibold transition-all inline-flex items-center justify-center gap-2'
  const variants = {
    primary: 'bg-ambulance-red text-white hover:bg-ambulance-dark shadow-lg hover:shadow-xl',
    secondary: 'bg-slate-200 text-slate-800 hover:bg-slate-300',
    success: 'bg-signal-green text-white hover:bg-green-600',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  }
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`${base} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  )
}
