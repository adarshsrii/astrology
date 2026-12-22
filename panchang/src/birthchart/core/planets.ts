/**
 * Planetary Position Calculator
 * Calculate sidereal positions for all 9 Vedic grahas.
 */

import { Ephemeris } from '../../calculations/ephemeris';
import { GrahaName, GrahaPosition, ALL_GRAHAS } from '../types';
import { SIGN_NAMES } from './constants';
import { determineDignity, getDignitySymbol, determineCombustion } from './states';

// Nakshatra data (inline to avoid circular deps)
const NAKSHATRA_DATA: Array<{ name: string; lord: string }> = [
  { name: 'Ashwini',           lord: 'Ketu' },
  { name: 'Bharani',           lord: 'Venus' },
  { name: 'Krittika',          lord: 'Sun' },
  { name: 'Rohini',            lord: 'Moon' },
  { name: 'Mrigashira',        lord: 'Mars' },
  { name: 'Ardra',             lord: 'Rahu' },
  { name: 'Punarvasu',         lord: 'Jupiter' },
  { name: 'Pushya',            lord: 'Saturn' },
  { name: 'Ashlesha',          lord: 'Mercury' },
  { name: 'Magha',             lord: 'Ketu' },
  { name: 'Purva Phalguni',    lord: 'Venus' },
  { name: 'Uttara Phalguni',   lord: 'Sun' },
  { name: 'Hasta',             lord: 'Moon' },
  { name: 'Chitra',            lord: 'Mars' },
  { name: 'Swati',             lord: 'Rahu' },
  { name: 'Vishakha',          lord: 'Jupiter' },
  { name: 'Anuradha',          lord: 'Saturn' },
  { name: 'Jyeshtha',          lord: 'Mercury' },
  { name: 'Moola',             lord: 'Ketu' },
  { name: 'Purva Ashadha',     lord: 'Venus' },
  { name: 'Uttara Ashadha',    lord: 'Sun' },
  { name: 'Shravana',          lord: 'Moon' },
  { name: 'Dhanishtha',        lord: 'Mars' },
  { name: 'Shatabhisha',       lord: 'Rahu' },
  { name: 'Purva Bhadrapada',  lord: 'Jupiter' },
  { name: 'Uttara Bhadrapada', lord: 'Saturn' },
  { name: 'Revati',            lord: 'Mercury' },
];

function normalizeAngle(a: number): number {
  let n = a % 360;
  if (n < 0) n += 360;
  return n;
}

function computeNakshatra(lon: number): {
  name: string; number: number; pada: number; lord: string;
} {
  const oneNak = 360 / 27;
  const onePada = oneNak / 4;
  const norm = normalizeAngle(lon);
  const idx = Math.floor(norm / oneNak);
  const posInNak = norm - idx * oneNak;
  const pada = Math.min(Math.floor(posInNak / onePada) + 1, 4);
  const nk = NAKSHATRA_DATA[idx] || { name: 'Unknown', lord: 'Unknown' };
  return { name: nk.name, number: idx + 1, pada, lord: nk.lord };
}

/**
 * Calculate sidereal positions for all 9 grahas.
 */
export function calculateAllPlanets(
  utcDate: Date,
  ayanamsa: number,
  ephemeris: Ephemeris,
): GrahaPosition[] {
  const positions: GrahaPosition[] = [];

  // First, calculate Sun position (needed for combustion checks)
  let sunSiderealLon = 0;

  for (const graha of ALL_GRAHAS) {
    // One call for position and speed: asking twice evaluated each series six times.
    const pos = ephemeris.calculatePositionWithSpeed(utcDate, graha);
    const siderealLon = normalizeAngle(pos.longitude - ayanamsa);
    const speed = pos.speed;

    // Rahu & Ketu are always retrograde
    let retrograde: boolean;
    if (graha === 'Rahu' || graha === 'Ketu') {
      retrograde = true;
    } else {
      retrograde = speed < 0;
    }

    const signNumber = Math.floor(siderealLon / 30) + 1;
    const degreeInSign = siderealLon - (signNumber - 1) * 30;
    const nak = computeNakshatra(siderealLon);

    const dignity = determineDignity(graha, signNumber, degreeInSign);
    const symbol = getDignitySymbol(dignity);

    if (graha === 'Sun') {
      sunSiderealLon = siderealLon;
    }

    positions.push({
      name: graha,
      longitude: Math.round(siderealLon * 10000) / 10000,
      latitude: pos.latitude,
      speed: Math.round(speed * 10000) / 10000,
      retrograde,
      signName: SIGN_NAMES[signNumber] || 'Unknown',
      signNumber,
      degreeInSign: Math.round(degreeInSign * 100) / 100,
      nakshatra: nak.name,
      nakshatraNumber: nak.number,
      nakshatraPada: nak.pada,
      nakshatraLord: nak.lord,
      dignity,
      isCombust: false, // will be filled below
      combustOrb: 0,
      symbol,
    });
  }

  // Now compute combustion for each planet (need Sun's position)
  for (const gp of positions) {
    if (gp.name === 'Sun') {
      sunSiderealLon = gp.longitude;
      break;
    }
  }

  for (const gp of positions) {
    const comb = determineCombustion(gp.name, gp.longitude, sunSiderealLon, gp.retrograde);
    gp.isCombust = comb.isCombust;
    gp.combustOrb = comb.orb;
  }

  return positions;
}

/** Speed in degrees/day; negative means retrograde. */

