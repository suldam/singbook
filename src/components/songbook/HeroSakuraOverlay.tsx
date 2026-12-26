const PETALS = [
  { left: '16%', size: 11, dur: '11s', delay: '0s', opacity: 0.7 },
  { left: '34%', size: 9, dur: '13.5s', delay: '-4s', opacity: 0.55 },
  { left: '52%', size: 13, dur: '10.5s', delay: '-2.2s', opacity: 0.65 },
  { left: '68%', size: 10, dur: '12.2s', delay: '-7.5s', opacity: 0.6 },
  { left: '82%', size: 12, dur: '9.8s', delay: '-1.5s', opacity: 0.75 },
  { left: '93%', size: 9, dur: '14s', delay: '-5.8s', opacity: 0.5 },
];

const STARS = [
  { left: '24%', top: '20%', size: 4, dur: '3.4s', delay: '0s' },
  { left: '46%', top: '14%', size: 5, dur: '4.2s', delay: '-1.4s' },
  { left: '64%', top: '28%', size: 3.5, dur: '2.9s', delay: '-0.8s' },
  { left: '78%', top: '18%', size: 4.5, dur: '3.8s', delay: '-2.1s' },
  { left: '89%', top: '34%', size: 4, dur: '4.6s', delay: '-0.5s' },
];

export function HeroSakuraOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-[5]" aria-hidden="true">
      {/* Subtle twinkling starlight motes */}
      {STARS.map((st, idx) => (
        <span
          key={`star-${idx}`}
          className="absolute rounded-full animate-twinkle"
          style={
            {
              left: st.left,
              top: st.top,
              width: `${st.size}px`,
              height: `${st.size}px`,
              background: 'radial-gradient(circle, #ffffff 0%, rgba(244, 154, 193, 0.85) 60%, transparent 100%)',
              boxShadow: '0 0 8px rgba(255, 232, 245, 0.8)',
              '--dur': st.dur,
              '--delay': st.delay,
            } as React.CSSProperties
          }
        />
      ))}

      {/* Gentle drifting sakura petals */}
      {PETALS.map((petal, idx) => (
        <svg
          key={`petal-${idx}`}
          viewBox="0 0 24 24"
          className="absolute -top-4 animate-petal"
          style={
            {
              left: petal.left,
              width: `${petal.size}px`,
              height: `${petal.size}px`,
              '--dur': petal.dur,
              '--delay': petal.delay,
            } as React.CSSProperties
          }
        >
          <path
            d="M12 2C7.2 5.4 5 10.6 7 15.8c1.1 2.8 3.2 4.6 5 6.2 1.8-1.6 3.9-3.4 5-6.2C19 10.6 16.8 5.4 12 2Z"
            fill="#ffd1e6"
            fillOpacity={petal.opacity}
          />
        </svg>
      ))}
    </div>
  );
}
