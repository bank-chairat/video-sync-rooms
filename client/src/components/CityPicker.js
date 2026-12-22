import { useEffect, useRef, useState } from 'react';
import { findCities } from '../utils/cities';

const WIDTH = 288;
const EDGE = 8;

// opens under the clock that was clicked, as tall as the space there; only a very short window moves it up
const place = (anchor, right) => {
  const box = anchor.getBoundingClientRect();
  const under = window.innerHeight - box.bottom - EDGE * 2;
  const height = Math.min(300, Math.max(under, 190), window.innerHeight - EDGE * 2);
  const width = Math.min(WIDTH, window.innerWidth - EDGE * 2);
  const left = right ? box.right - width : box.left;
  return {
    maxHeight: height,
    width,
    top: Math.max(EDGE, Math.min(box.bottom + EDGE, window.innerHeight - height - EDGE)),
    left: Math.max(EDGE, Math.min(left, window.innerWidth - width - EDGE)),
  };
};

const CityPicker = ({ anchor, right, current, timeIn, onPick, onClose }) => {
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  const [style] = useState(() => place(anchor, right));
  const panel = useRef(null);
  const input = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  const cities = findCities(text);

  useEffect(() => {
    // on a phone the keyboard would cover the list, so it waits for a tap
    if (window.matchMedia('(hover: hover)').matches) input.current.focus();
    const outside = (e) => { if (!panel.current.contains(e.target) && !anchor.contains(e.target)) close.current(); };
    const width = window.innerWidth;
    const resized = () => { if (window.innerWidth !== width) close.current(); }; // a keyboard only changes the height
    const escape = (e) => { if (e.key === 'Escape') { close.current(); anchor.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    window.addEventListener('resize', resized);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('resize', resized);
    };
  }, [anchor]);

  useEffect(() => {
    panel.current.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active, text]);

  const pick = (city) => { onPick(city); anchor.focus({ preventScroll: true }); };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(Math.max(0, Math.min(cities.length - 1, active + (e.key === 'ArrowDown' ? 1 : -1))));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (cities[active]) pick(cities[active]);
    }
  };

  return (
    <div ref={panel} role="dialog" aria-label="Choose a city" style={style} className="fixed z-10 flex flex-col overflow-hidden rounded-3xl border border-line bg-white p-1.5 text-left">
      <input
        ref={input}
        className="w-full flex-none rounded-full bg-wash px-4 py-2 text-sm text-ink outline-none placeholder:text-mute"
        value={text}
        onChange={(e) => { setText(e.target.value); setActive(0); }}
        onKeyDown={onKeyDown}
        placeholder={`Change ${current.name}`}
        aria-label="Search for a city or country"
        aria-controls="city-list"
        autoComplete="off"
        spellCheck="false"
      />
      <div id="city-list" role="listbox" aria-label="Cities" className="mt-1.5 min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {cities.map((city, i) => (
          <button
            key={`${city.name} ${city.timeZone}`}
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={i === active}
            className={`flex w-full items-baseline gap-2 rounded-full px-4 py-1.5 text-sm ${i === active ? 'bg-soft' : ''}`}
            onPointerMove={() => i !== active && setActive(i)}
            onClick={() => pick(city)}
          >
            <span className="min-w-0 truncate">{city.name}<span className="ml-2 text-mute">{city.place !== city.name && city.place}</span></span>
            <span className="ml-auto flex-none tabular-nums text-[13px] text-mute">{timeIn(city.timeZone)}</span>
          </button>
        ))}
        {!cities.length && <p className="px-4 py-1.5 text-sm text-mute">No city by that name. Try a bigger one nearby.</p>}
      </div>
    </div>
  );
};

export default CityPicker;
