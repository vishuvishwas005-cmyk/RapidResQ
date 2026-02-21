export default function Select({ className = '', ...props }) {
  return (
    <select
      className={`w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-ambulance-red focus:border-transparent outline-none transition bg-white ${className}`}
      {...props}
    />
  )
}
