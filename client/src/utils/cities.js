// The cities people are most likely to look for, then every other time zone the browser knows.
const KNOWN = `New York|USA|America/New_York
Bangkok|Thailand|Asia/Bangkok
Los Angeles|USA|America/Los_Angeles
San Francisco|USA|America/Los_Angeles
Chicago|USA|America/Chicago
London|UK|Europe/London
Paris|France|Europe/Paris
Tokyo|Japan|Asia/Tokyo
Seoul|South Korea|Asia/Seoul
Singapore|Singapore|Asia/Singapore
Sydney|Australia|Australia/Sydney
Dubai|UAE|Asia/Dubai
Chiang Mai|Thailand|Asia/Bangkok
Phuket|Thailand|Asia/Bangkok
Boston|USA|America/New_York
Miami|USA|America/New_York
Washington DC|USA|America/New_York
Seattle|USA|America/Los_Angeles
Las Vegas|USA|America/Los_Angeles
Houston|USA|America/Chicago
Dallas|USA|America/Chicago
Denver|USA|America/Denver
Phoenix|USA|America/Phoenix
Honolulu|Hawaii, USA|Pacific/Honolulu
Toronto|Canada|America/Toronto
Vancouver|Canada|America/Vancouver
Mexico City|Mexico|America/Mexico_City
São Paulo|Brazil|America/Sao_Paulo
Rio de Janeiro|Brazil|America/Sao_Paulo
Buenos Aires|Argentina|America/Argentina/Buenos_Aires
Berlin|Germany|Europe/Berlin
Munich|Germany|Europe/Berlin
Madrid|Spain|Europe/Madrid
Barcelona|Spain|Europe/Madrid
Rome|Italy|Europe/Rome
Milan|Italy|Europe/Rome
Amsterdam|Netherlands|Europe/Amsterdam
Zurich|Switzerland|Europe/Zurich
Stockholm|Sweden|Europe/Stockholm
Istanbul|Turkey|Europe/Istanbul
Cairo|Egypt|Africa/Cairo
Lagos|Nigeria|Africa/Lagos
Nairobi|Kenya|Africa/Nairobi
Cape Town|South Africa|Africa/Johannesburg
Mumbai|India|Asia/Kolkata
Delhi|India|Asia/Kolkata
Kolkata|India|Asia/Kolkata
Bangalore|India|Asia/Kolkata
Kathmandu|Nepal|Asia/Kathmandu
Yangon|Myanmar|Asia/Yangon
Hanoi|Vietnam|Asia/Ho_Chi_Minh
Ho Chi Minh City|Vietnam|Asia/Ho_Chi_Minh
Phnom Penh|Cambodia|Asia/Phnom_Penh
Vientiane|Laos|Asia/Vientiane
Kuala Lumpur|Malaysia|Asia/Kuala_Lumpur
Jakarta|Indonesia|Asia/Jakarta
Bali|Indonesia|Asia/Makassar
Manila|Philippines|Asia/Manila
Hong Kong|Hong Kong|Asia/Hong_Kong
Taipei|Taiwan|Asia/Taipei
Shanghai|China|Asia/Shanghai
Beijing|China|Asia/Shanghai
Osaka|Japan|Asia/Tokyo
Busan|South Korea|Asia/Seoul
Melbourne|Australia|Australia/Melbourne
Perth|Australia|Australia/Perth
Auckland|New Zealand|Pacific/Auckland`.split('\n').map((line) => {
  const [name, place, timeZone] = line.split('|');
  return { name, place, timeZone };
});

export const DEFAULT_CITIES = [KNOWN[0], KNOWN[1]];

const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// older spellings some browsers still list, already covered above
const OLD = /\/(Calcutta|Saigon|Katmandu|Rangoon|Johannesburg|Makassar)$/;
let all;
const everyCity = () => {
  if (all) return all;
  const names = new Set(KNOWN.map((city) => plain(city.name)));
  const zones = Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : [];
  all = [...KNOWN, ...zones
    .filter((zone) => zone.includes('/') && !zone.startsWith('Etc/') && !OLD.test(zone))
    .map((timeZone) => {
      const parts = timeZone.replace(/_/g, ' ').split('/');
      return { name: parts[parts.length - 1], place: parts.length > 2 ? parts[1] : parts[0], timeZone };
    })
    .filter((city) => !names.has(plain(city.name)))];
  return all;
};

// names that start with what was typed come first, then anything that contains it
export const findCities = (text) => {
  const q = plain(text.trim());
  if (!q) return KNOWN;
  const starts = [], has = [];
  everyCity().forEach((city) => {
    if (plain(city.name).startsWith(q)) starts.push(city);
    else if (plain(`${city.name} ${city.place}`).includes(q)) has.push(city);
  });
  return [...starts, ...has].slice(0, 60);
};
