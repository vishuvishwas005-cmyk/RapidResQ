import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.15, delayChildren: 0.2 },
  },
}

const item = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0 },
}

const cards = [
  { to: '/ambulance-login', icon: '🚑', title: 'Ambulance Login', desc: 'Login & control signals', variant: 'primary' },
  { to: '/police-login', icon: '👮', title: 'Police Dashboard', desc: 'Real-time accident alerts', variant: 'secondary' },
  { to: '/public-map', icon: '🗺️', title: 'Public Map View', desc: 'Real-time tracking', variant: 'secondary' },
  { to: '/admin', icon: '⚙️', title: 'Admin Dashboard', desc: 'Monitor system', variant: 'tertiary' },
  { to: '/hospital-dashboard', icon: '🏥', title: 'Hospital Dashboard', desc: 'Analytics & Operations', variant: 'quaternary' },
]

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-hidden relative bg-slate-950">
      {/* Animated gradient orbs */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{ duration: 8, repeat: Infinity }}
          className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-red-500/30 blur-3xl"
        />
        <motion.div
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.2, 0.4, 0.2],
          }}
          transition={{ duration: 6, repeat: Infinity }}
          className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-amber-500/20 blur-3xl"
        />
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full border border-white/5"
        />
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full border border-red-500/10"
        />
      </div>

      {/* Grid pattern overlay */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: '60px 60px',
        }}
      />

      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center p-6">
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="text-center max-w-4xl w-full"
        >
          {/* Logo/Icon */}
          <motion.div
            variants={item}
            className="flex justify-center mb-6"
          >
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 2.5, repeat: Infinity }}
              className="w-24 h-24 rounded-2xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center text-5xl shadow-2xl shadow-red-500/30"
            >
              🚑
            </motion.div>
          </motion.div>

          <motion.h1
            variants={item}
            className="text-4xl md:text-7xl font-bold text-white mb-4 tracking-tight"
          >
            Ambulance Priority System
          </motion.h1>
          <motion.p
            variants={item}
            className="text-slate-400 text-lg md:text-xl mb-16 max-w-2xl mx-auto"
          >
            Real-time tracking, traffic signal control, and emergency routing
          </motion.p>

          {/* Card buttons */}
          <motion.div
            variants={container}
            className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto"
          >
            {cards.map((c, i) => (
              <motion.div key={c.to} variants={item}>
                <Link to={c.to}>
                  <motion.div
                    whileHover={{ scale: 1.05, y: -5 }}
                    whileTap={{ scale: 0.98 }}
                    className={`
                      p-6 rounded-2xl backdrop-blur-xl border transition-all
                      ${c.variant === 'primary'
                        ? 'bg-red-500/20 border-red-500/40 hover:bg-red-500/30 hover:border-red-500/60 shadow-lg shadow-red-500/10'
                        : c.variant === 'secondary'
                          ? 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
                          : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
                      }
                    `}
                  >
                    <motion.span
                      className="text-4xl block mb-3"
                      animate={{ rotate: [0, 5, -5, 0] }}
                      transition={{ duration: 3, repeat: Infinity, delay: i * 0.2 }}
                    >
                      {c.icon}
                    </motion.span>
                    <h3 className="font-bold text-white text-lg mb-1">{c.title}</h3>
                    <p className="text-slate-400 text-sm">{c.desc}</p>
                  </motion.div>
                </Link>
              </motion.div>
            ))}
          </motion.div>

          {/* Decorative pulse */}
          <motion.div
            variants={item}
            className="mt-16 flex justify-center gap-2"
          >
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                animate={{ scale: [1, 1.3, 1], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2 }}
                className="w-2 h-2 rounded-full bg-red-500"
              />
            ))}
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
}
