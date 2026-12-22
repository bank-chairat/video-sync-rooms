import { useEffect, useRef, useState } from 'react';
import CityPicker from './CityPicker';
import { DEFAULT_CITIES } from '../utils/cities';
import { getCities, saveCities } from '../utils/session';

const format = (date, options) => new Intl.DateTimeFormat('en-US', options).format(date);

// two people, two times of day, one line between them; click a clock to move it to another city
const CityClocks = () => {
  const [now, setNow] = useState(() => new Date());
  const [cities, setCities] = useState(() => getCities() || DEFAULT_CITIES);
  const [open, setOpen] = useState(null); // which clock is being changed
  const buttons = useRef([]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeIn = (timeZone) => format(now, { hour: 'numeric', minute: '2-digit', timeZone });
  const pick = (city) => {
    const next = cities.map((old, i) => (i === open ? city : old));
    setCities(next);
    saveCities(next);
    setOpen(null);
  };

  const [left, right] = cities.map(({ name, timeZone }, i) => (
    <button
      key={i}
      ref={(el) => { buttons.current[i] = el; }}
      type="button"
      title="Change city"
      aria-haspopup="dialog"
      aria-expanded={open === i}
      onClick={() => setOpen(open === i ? null : i)}
      className={`group min-w-0 rounded-2xl ${i ? 'text-right' : 'text-left'}`}
    >
      <span className="block whitespace-nowrap tabular-nums text-2xl sm:text-3xl">{timeIn(timeZone)}</span>
      <span className={`mt-1 block text-sm group-hover:text-ink ${open === i ? 'text-ink' : 'text-mute'}`}>
        {name}, <span className="sm:hidden">{format(now, { weekday: 'short', timeZone })}</span>
        <span className="hidden sm:inline">{format(now, { weekday: 'long', timeZone })}</span>
      </span>
    </button>
  ));

  return (
    <div className="flex items-start gap-4 sm:gap-6">
      {left}
      <div className="mt-4 h-px min-w-4 flex-1 bg-line sm:mt-[18px]" aria-hidden="true" />
      {right}
      {open !== null && (
        <CityPicker key={open} anchor={buttons.current[open]} right={open === 1} current={cities[open]} timeIn={timeIn} onPick={pick} onClose={() => setOpen(null)} />
      )}
    </div>
  );
};

export default CityClocks;
