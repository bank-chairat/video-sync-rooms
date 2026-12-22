import { useState } from 'react';

const LOOP = 15000; // same length as the logo animation in index.css

// "We" is handwritten, one color per person; "Tube" is the plain player next to it.
// The colors follow the clock, so everyone in a room sees the same pair at the same time.
const Logo = ({ className = '' }) => {
  const [clock] = useState(() => ({ animationDelay: `-${Date.now() % LOOP}ms` }));
  return (
    <span role="img" aria-label="WeTube" className={`inline-block whitespace-nowrap leading-none ${className}`}>
      <span className="-ml-[0.13em] font-we text-[1.33em] leading-none">
        <span className="logo-one" style={clock}>W</span><span className="logo-two" style={clock}>e</span>
      </span>
      <span className="ml-[0.04em] font-tube font-light tracking-[-0.03em]">Tube</span>
    </span>
  );
};

export default Logo;
