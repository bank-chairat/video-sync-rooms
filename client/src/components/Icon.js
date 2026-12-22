// thin 1px outlines, drawn in the text color
const PATHS = {
  queue: 'M2 4h12M2 8h7M2 12h7M11.5 8v4.5l3-2.25z',
  chat: 'M2 3h12v8.5H7L4.5 13.500v-2H2z',
  send: 'M2.500 3 13.500 8l-11 5 2-5zM4.500 8h9',
  close: 'm4 4 8 8M12 4l-8 8',
};

const Icon = ({ name, size = 18 }) => (
  <svg viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" aria-hidden="true"><path d={PATHS[name]} /></svg>
);

export default Icon;
