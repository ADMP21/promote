const BULBS = [
  { x: 4, y: 12, color: 'gold', delay: '0s' },
  { x: 11, y: 18, color: 'red', delay: '0.4s' },
  { x: 18, y: 20, color: 'green', delay: '0.9s' },
  { x: 25, y: 16, color: 'snow', delay: '0.2s' },
  { x: 32, y: 12, color: 'gold', delay: '1.1s' },
  { x: 39, y: 17, color: 'red', delay: '0.6s' },
  { x: 46, y: 21, color: 'green', delay: '1.4s' },
  { x: 54, y: 21, color: 'gold', delay: '0.3s' },
  { x: 61, y: 17, color: 'snow', delay: '1.0s' },
  { x: 68, y: 12, color: 'red', delay: '0.7s' },
  { x: 75, y: 16, color: 'green', delay: '1.3s' },
  { x: 82, y: 20, color: 'gold', delay: '0.5s' },
  { x: 89, y: 18, color: 'red', delay: '1.2s' },
  { x: 96, y: 12, color: 'green', delay: '0.8s' },
]

const HERO_CRYSTALS = [
  { left: 5, size: 28, duration: 11.5, delay: -1.2, opacity: 0.94, drift: 34, spin: 12 },
  { left: 12, size: 22, duration: 13.8, delay: -5.4, opacity: 0.88, drift: -30, spin: -14 },
  { left: 20, size: 32, duration: 10.6, delay: -8.1, opacity: 0.96, drift: 42, spin: 10 },
  { left: 27, size: 24, duration: 14.5, delay: -2.7, opacity: 0.86, drift: -36, spin: -13 },
  { left: 35, size: 30, duration: 12.2, delay: -10.3, opacity: 0.95, drift: 32, spin: 11 },
  { left: 43, size: 21, duration: 15.2, delay: -4.0, opacity: 0.85, drift: -28, spin: -15 },
  { left: 51, size: 34, duration: 11.0, delay: -6.8, opacity: 0.98, drift: 46, spin: 9 },
  { left: 58, size: 24, duration: 13.4, delay: -12.1, opacity: 0.9, drift: -34, spin: -12 },
  { left: 66, size: 29, duration: 11.8, delay: -3.5, opacity: 0.93, drift: 38, spin: 11 },
  { left: 73, size: 22, duration: 14.8, delay: -9.2, opacity: 0.87, drift: -32, spin: -14 },
  { left: 81, size: 31, duration: 10.8, delay: -1.9, opacity: 0.95, drift: 40, spin: 10 },
  { left: 88, size: 25, duration: 13.0, delay: -7.4, opacity: 0.9, drift: -38, spin: -12 },
  { left: 94, size: 28, duration: 12.4, delay: -11.0, opacity: 0.92, drift: 30, spin: 13 },
  { left: 47, size: 23, duration: 15.8, delay: -14.2, opacity: 0.86, drift: -30, spin: -16 },
]

const MID_STARS = [
  { left: 3, size: 16, duration: 14.5, delay: -2.0, opacity: 0.84, drift: -22, spin: -10 },
  { left: 9, size: 14, duration: 17.2, delay: -7.6, opacity: 0.78, drift: 26, spin: 12 },
  { left: 16, size: 18, duration: 13.6, delay: -11.4, opacity: 0.88, drift: -28, spin: -9 },
  { left: 23, size: 15, duration: 18.4, delay: -4.2, opacity: 0.8, drift: 24, spin: 11 },
  { left: 30, size: 19, duration: 15.0, delay: -9.8, opacity: 0.9, drift: -32, spin: -10 },
  { left: 38, size: 14, duration: 19.2, delay: -1.5, opacity: 0.76, drift: 20, spin: 13 },
  { left: 45, size: 17, duration: 14.2, delay: -6.3, opacity: 0.86, drift: -26, spin: -11 },
  { left: 53, size: 15, duration: 16.8, delay: -13.1, opacity: 0.82, drift: 28, spin: 10 },
  { left: 60, size: 18, duration: 13.9, delay: -3.1, opacity: 0.88, drift: -24, spin: -12 },
  { left: 68, size: 14, duration: 18.0, delay: -8.7, opacity: 0.78, drift: 22, spin: 14 },
  { left: 75, size: 19, duration: 14.6, delay: -15.0, opacity: 0.9, drift: -30, spin: -9 },
  { left: 82, size: 15, duration: 17.5, delay: -5.1, opacity: 0.8, drift: 25, spin: 11 },
  { left: 89, size: 17, duration: 15.4, delay: -10.6, opacity: 0.85, drift: -28, spin: -10 },
  { left: 96, size: 14, duration: 19.6, delay: -2.8, opacity: 0.76, drift: 20, spin: 13 },
  { left: 28, size: 16, duration: 16.0, delay: -14.4, opacity: 0.82, drift: 24, spin: 12 },
  { left: 56, size: 17, duration: 15.6, delay: -0.9, opacity: 0.85, drift: -22, spin: -11 },
  { left: 71, size: 15, duration: 17.8, delay: -12.3, opacity: 0.8, drift: 26, spin: 10 },
  { left: 85, size: 18, duration: 14.0, delay: -6.7, opacity: 0.88, drift: -28, spin: -12 },
]

const SOFT_FLURRIES = [
  { left: 2, size: 8, duration: 16.5, delay: -1.0, opacity: 0.68, drift: 16 },
  { left: 7, size: 10, duration: 19.0, delay: -6.2, opacity: 0.76, drift: -18 },
  { left: 13, size: 7, duration: 21.5, delay: -11.8, opacity: 0.62, drift: 14 },
  { left: 18, size: 9, duration: 17.2, delay: -4.5, opacity: 0.72, drift: -20 },
  { left: 24, size: 6, duration: 23.0, delay: -15.4, opacity: 0.58, drift: 15 },
  { left: 31, size: 11, duration: 15.8, delay: -8.3, opacity: 0.82, drift: -22 },
  { left: 36, size: 7, duration: 20.4, delay: -2.9, opacity: 0.64, drift: 18 },
  { left: 41, size: 9, duration: 18.2, delay: -13.0, opacity: 0.74, drift: -16 },
  { left: 48, size: 8, duration: 19.6, delay: -5.7, opacity: 0.7, drift: 20 },
  { left: 54, size: 10, duration: 16.2, delay: -10.1, opacity: 0.78, drift: -18 },
  { left: 59, size: 6, duration: 22.4, delay: -3.8, opacity: 0.6, drift: 14 },
  { left: 64, size: 9, duration: 17.6, delay: -14.7, opacity: 0.72, drift: -22 },
  { left: 70, size: 11, duration: 15.4, delay: -7.1, opacity: 0.8, drift: 24 },
  { left: 76, size: 7, duration: 21.0, delay: -12.5, opacity: 0.64, drift: -16 },
  { left: 80, size: 8, duration: 18.8, delay: -1.8, opacity: 0.68, drift: 18 },
  { left: 86, size: 10, duration: 16.8, delay: -9.4, opacity: 0.76, drift: -20 },
  { left: 91, size: 7, duration: 22.0, delay: -4.9, opacity: 0.62, drift: 15 },
  { left: 95, size: 9, duration: 17.4, delay: -16.2, opacity: 0.74, drift: -18 },
  { left: 15, size: 8, duration: 20.0, delay: -17.5, opacity: 0.66, drift: 16 },
  { left: 62, size: 9, duration: 18.6, delay: -19.0, opacity: 0.72, drift: -18 },
]

const SNOWFLAKES = [
  ...HERO_CRYSTALS.map((item) => ({ ...item, variant: 'crystal' })),
  ...MID_STARS.map((item) => ({ ...item, variant: 'star' })),
  ...SOFT_FLURRIES.map((item) => ({ ...item, variant: 'dot' })),
]

function CrystalFlakeSvg() {
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
      <line x1="16" y1="2" x2="16" y2="30" />
      <line x1="3.88" y1="9" x2="28.12" y2="23" />
      <line x1="28.12" y1="9" x2="3.88" y2="23" />
      <polyline points="12.5,5.5 16,9 19.5,5.5" />
      <polyline points="12.5,26.5 16,23 19.5,26.5" />
      <polyline points="5.2,13.6 9.8,12.4 8.6,7.8" />
      <polyline points="23.4,24.2 22.2,19.6 26.8,18.4" />
      <polyline points="23.4,7.8 22.2,12.4 26.8,13.6" />
      <polyline points="5.2,18.4 9.8,19.6 8.6,24.2" />
      <circle cx="16" cy="16" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  )
}

function StarFlakeSvg() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <line x1="12" y1="2" x2="12" y2="22" />
      <line x1="3.34" y1="7" x2="20.66" y2="17" />
      <line x1="20.66" y1="7" x2="3.34" y2="17" />
      <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
    </svg>
  )
}

export default function ChristmasOverlay() {
  return (
    <>
      <div className="display-xmas-garland" aria-hidden="true">
        <svg className="display-xmas-wire" viewBox="0 0 1000 32" preserveAspectRatio="none">
          <path
            d="M0,4 Q166,28 333,8 T666,10 T1000,6"
            fill="none"
            stroke="rgba(253, 224, 71, 0.32)"
            strokeWidth="1.6"
          />
        </svg>
        <div className="display-xmas-bulbs">
          {BULBS.map((bulb, idx) => (
            <span
              key={idx}
              className={`display-xmas-bulb display-xmas-bulb--${bulb.color}`}
              style={{
                left: `${bulb.x}%`,
                top: `${bulb.y}px`,
                '--twinkle-delay': bulb.delay,
              }}
            />
          ))}
        </div>
      </div>

      <div className="display-xmas-snow" aria-hidden="true">
        {SNOWFLAKES.map((flake, idx) => (
          <span
            key={idx}
            className={`display-xmas-flake display-xmas-flake--${flake.variant}`}
            style={{
              left: `${flake.left}%`,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              '--snow-duration': `${flake.duration}s`,
              '--snow-delay': `${flake.delay}s`,
              '--snow-opacity': flake.opacity,
              '--snow-drift': `${flake.drift}px`,
              '--snow-spin': `${Math.abs(flake.spin ?? 12)}s`,
            }}
          >
            {flake.variant === 'crystal' && (
              <span className={`display-xmas-flake-inner ${flake.spin < 0 ? 'display-xmas-flake-inner--ccw' : ''}`}>
                <CrystalFlakeSvg />
              </span>
            )}
            {flake.variant === 'star' && (
              <span className={`display-xmas-flake-inner ${flake.spin < 0 ? 'display-xmas-flake-inner--ccw' : ''}`}>
                <StarFlakeSvg />
              </span>
            )}
          </span>
        ))}
      </div>
    </>
  )
}
