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

const SNOWFLAKES = [
  { left: 4, size: 5, duration: 11, delay: 0, opacity: 0.55, drift: 18 },
  { left: 9, size: 7, duration: 14, delay: -3, opacity: 0.7, drift: -22 },
  { left: 14, size: 4, duration: 10, delay: -6, opacity: 0.45, drift: 14 },
  { left: 19, size: 8, duration: 16, delay: -2, opacity: 0.65, drift: -16 },
  { left: 24, size: 5, duration: 12, delay: -8, opacity: 0.5, drift: 24 },
  { left: 29, size: 6, duration: 13, delay: -1, opacity: 0.6, drift: -18 },
  { left: 34, size: 4, duration: 9.5, delay: -5, opacity: 0.45, drift: 12 },
  { left: 39, size: 7, duration: 15, delay: -7, opacity: 0.72, drift: -20 },
  { left: 44, size: 5, duration: 11.5, delay: -4, opacity: 0.55, drift: 16 },
  { left: 49, size: 8, duration: 17, delay: -9, opacity: 0.6, drift: -24 },
  { left: 54, size: 4, duration: 10.5, delay: -2.5, opacity: 0.45, drift: 15 },
  { left: 59, size: 6, duration: 13.5, delay: -6.5, opacity: 0.68, drift: -14 },
  { left: 64, size: 5, duration: 12, delay: -1.5, opacity: 0.52, drift: 20 },
  { left: 69, size: 7, duration: 14.5, delay: -4.5, opacity: 0.65, drift: -18 },
  { left: 74, size: 4, duration: 10, delay: -7.5, opacity: 0.48, drift: 14 },
  { left: 79, size: 8, duration: 16, delay: -3.5, opacity: 0.62, drift: -22 },
  { left: 84, size: 5, duration: 11, delay: -8.5, opacity: 0.55, drift: 16 },
  { left: 89, size: 6, duration: 13, delay: -0.5, opacity: 0.68, drift: -15 },
  { left: 93, size: 4, duration: 10.5, delay: -5.5, opacity: 0.45, drift: 12 },
  { left: 97, size: 7, duration: 15, delay: -2, opacity: 0.6, drift: -20 },
  { left: 17, size: 5, duration: 12.5, delay: -10, opacity: 0.5, drift: 22 },
  { left: 42, size: 6, duration: 14, delay: -11, opacity: 0.58, drift: -16 },
  { left: 67, size: 5, duration: 11.5, delay: -9.5, opacity: 0.52, drift: 18 },
  { left: 87, size: 6, duration: 13.5, delay: -12, opacity: 0.6, drift: -18 },
]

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
            className="display-xmas-flake"
            style={{
              left: `${flake.left}%`,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              '--snow-duration': `${flake.duration}s`,
              '--snow-delay': `${flake.delay}s`,
              '--snow-opacity': flake.opacity,
              '--snow-drift': `${flake.drift}px`,
            }}
          />
        ))}
      </div>
    </>
  )
}
