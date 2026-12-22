import { calculateMuhurats, MuhuratEntry } from '../../panchang/src/timings/muhurat';

/**
 * Reference data: Delhi, March 20 2026 (Friday)
 * Sunrise: 06:10, Sunset: 18:17
 * Day duration: 727 min, muhurta = 727/15 ≈ 48.47 min
 *
 * Expected (approx from Nakshatrica/DrikPanchang):
 *   Brahma Muhurta: ~04:33 - 05:22
 *   Abhijit Muhurat: ~11:49 - 12:38 (7th-9th muhurta)
 */

describe('calculateMuhurats', () => {
  const sunrise = '06:10';
  const sunset = '18:17';
  const date = '2026-03-20';
  const lat = 26.98;
  const lon = 80.92;
  const tz = 'Asia/Kolkata';

  let muhurats: MuhuratEntry[];

  beforeAll(() => {
    muhurats = calculateMuhurats({ sunrise, sunset, date, lat, lon, tz });
  });

  test('returns 7 muhurats', () => {
    expect(muhurats.length).toBe(7);
  });

  test('all entries have required fields', () => {
    for (const m of muhurats) {
      expect(m.name).toBeTruthy();
      expect(m.startTime).toMatch(/^\d{2}:\d{2}$/);
      expect(m.endTime).toMatch(/^\d{2}:\d{2}$/);
      expect(m.description).toBeTruthy();
    }
  });

  test('Brahma Muhurta is about 1h36m before sunrise', () => {
    const brahma = muhurats.find(m => m.name === 'Brahma Muhurta')!;
    expect(brahma).toBeDefined();
    // Should start around 04:33 (06:10 - 97min = 04:33)
    const startParts = brahma.startTime.split(':').map(Number);
    const startMin = startParts[0] * 60 + startParts[1];
    // Expect between 04:20 and 04:50
    expect(startMin).toBeGreaterThanOrEqual(4 * 60 + 20);
    expect(startMin).toBeLessThanOrEqual(4 * 60 + 50);
  });

  test('Abhijit Muhurat is around midday', () => {
    const abhijit = muhurats.find(m => m.name === 'Abhijit Muhurat')!;
    expect(abhijit).toBeDefined();
    const startParts = abhijit.startTime.split(':').map(Number);
    const startMin = startParts[0] * 60 + startParts[1];
    // Should be around 11:49 (sunrise + 7*48.47 = 06:10 + 339 = 11:49)
    expect(startMin).toBeGreaterThanOrEqual(11 * 60 + 30);
    expect(startMin).toBeLessThanOrEqual(12 * 60 + 10);
  });

  test('Vijaya Muhurat is in the afternoon', () => {
    const vijaya = muhurats.find(m => m.name === 'Vijaya Muhurat')!;
    expect(vijaya).toBeDefined();
    const startParts = vijaya.startTime.split(':').map(Number);
    const startMin = startParts[0] * 60 + startParts[1];
    // 11th muhurta (index 10): 06:10 + 10*48.47 = 06:10 + 485 = 14:15
    expect(startMin).toBeGreaterThanOrEqual(14 * 60);
    expect(startMin).toBeLessThanOrEqual(15 * 60);
  });

  test('Godhuli Muhurat is half a night muhurta from sunset', () => {
    const godhuli = muhurats.find(m => m.name === 'Godhuli Muhurat')!;
    expect(godhuli).toBeDefined();
    // night = 1440 - 727 = 713 min; half a muhurta = 713 / 30 = 23.77 min
    expect(godhuli.startTime).toBe('18:17');
    expect(godhuli.endTime).toBe('18:41');
  });

  test('Nishita Muhurat is around midnight', () => {
    const nishita = muhurats.find(m => m.name === 'Nishita Muhurat')!;
    expect(nishita).toBeDefined();
    const startParts = nishita.startTime.split(':').map(Number);
    const startMin = startParts[0] * 60 + startParts[1];
    // Midnight = sunset + nightDuration/2 = 18:17 + (713/2) = 18:17 + 356.5 = ~00:14 next day
    // So nishita: ~23:50 - 00:38
    expect(startMin).toBeGreaterThanOrEqual(23 * 60 + 30);
  });
});

describe('calculateMuhurats: night muhurtas and weekdays (Drik)', () => {
  const day = { sunrise: '06:10:00', sunset: '18:17:00', lat: 26.98, lon: 80.92, tz: 'Asia/Kolkata' };
  const find = (rows: MuhuratEntry[], name: string) => rows.find((m) => m.name === name);

  test('Brahma Muhurta is the 14th muhurta of the night before sunrise', () => {
    // night before = 720 min -> 48-min muhurtas: 06:10 - 96 = 04:34 to 06:10 - 48 = 05:22
    const rows = calculateMuhurats({ ...day, date: '2026-03-20', nightBefore: 720, nightAfter: 713 });
    expect(find(rows, 'Brahma Muhurta')).toMatchObject({ startTime: '04:34', endTime: '05:22' });
  });

  test('Nishita Muhurat is the 8th muhurta of the night after sunset', () => {
    // night after = 750 min -> 50-min muhurtas: 18:17 + 350 = 00:07 to 18:17 + 400 = 00:57
    const rows = calculateMuhurats({ ...day, date: '2026-03-20', nightBefore: 720, nightAfter: 750 });
    expect(find(rows, 'Nishita Muhurat')).toMatchObject({ startTime: '00:07', endTime: '00:57' });
  });

  test('no Abhijit Muhurat on a Wednesday', () => {
    expect(find(calculateMuhurats({ ...day, date: '2026-03-18' }), 'Abhijit Muhurat')).toBeUndefined();
    expect(find(calculateMuhurats({ ...day, date: '2026-03-19' }), 'Abhijit Muhurat')).toBeDefined();
  });

  test('a sunset past midnight still gives a whole day', () => {
    // Reykjavik, June: sunrise 03:00, sunset 00:30 next day -> a 21.5 h day
    const rows = calculateMuhurats({ ...day, sunrise: '03:00:00', sunset: '00:30:00', date: '2026-06-16', tz: 'Atlantic/Reykjavik' });
    expect(find(rows, 'Abhijit Muhurat')).toMatchObject({ startTime: '13:02', endTime: '14:28' });
  });
});
