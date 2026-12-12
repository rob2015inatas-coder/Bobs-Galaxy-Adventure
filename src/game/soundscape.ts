import { WeatherId } from './weather';

export interface AmbientSoundscapeParams {
  droneFreqHz: number;
  subFreqHz: number;
  waveform: OscillatorType;
  filterCutoffHz: number;
  droneGain: number;
  noiseGain: number;
  lfoRateHz: number;
}

/**
 * Deterministically maps a planet's temperature, weather, and orbital altitude
 * into procedural Web Audio synthesis parameters.
 */
export function computePlanetSoundscape(
  temperatureC: number,
  weather: WeatherId,
  inSpace: boolean,
): AmbientSoundscapeParams {
  // Temperature shapes harmonic root & timbre:
  // Sub-zero icy worlds sound airy/high; scorching magma worlds rumble low
  const tempNorm = Math.max(0, Math.min(1, (temperatureC + 80) / 340));
  const droneFreqHz = Math.round(148 - tempNorm * 82); // 148Hz (cold) -> 66Hz (hot)
  const subFreqHz = Math.round(droneFreqHz * 0.5);
  const waveform: OscillatorType =
    temperatureC > 95 ? 'sawtooth' : temperatureC < -15 ? 'sine' : 'triangle';

  if (inSpace) {
    return {
      droneFreqHz: Math.max(52, Math.round(droneFreqHz * 0.72)),
      subFreqHz: Math.max(28, Math.round(subFreqHz * 0.72)),
      waveform: 'sine',
      filterCutoffHz: 210,
      droneGain: 0.032,
      noiseGain: 0.008,
      lfoRateHz: 0.14,
    };
  }

  switch (weather) {
    case 'tornado':
    case 'sandstorm':
    case 'dust_storm':
    case 'blizzard':
    case 'cryo_gale':
      return {
        droneFreqHz,
        subFreqHz,
        waveform,
        filterCutoffHz: weather === 'tornado' ? 920 : 780,
        droneGain: 0.036,
        noiseGain: weather === 'tornado' ? 0.068 : 0.055,
        lfoRateHz: weather === 'tornado' ? 0.95 : 0.65,
      };
    case 'volcano_eruption':
    case 'earthquake':
    case 'heat_wave':
      return {
        droneFreqHz: Math.max(46, Math.round(droneFreqHz * 0.72)),
        subFreqHz: Math.max(26, Math.round(subFreqHz * 0.7)),
        waveform: 'sawtooth',
        filterCutoffHz: 340,
        droneGain: 0.048,
        noiseGain: 0.046,
        lfoRateHz: 1.25,
      };
    case 'acid_rain':
    case 'monsoon_deluge':
    case 'hail_tempest':
      return {
        droneFreqHz,
        subFreqHz,
        waveform,
        filterCutoffHz: 1450,
        droneGain: 0.03,
        noiseGain: 0.048,
        lfoRateHz: 0.42,
      };
    case 'ion_storm':
    case 'plasma_squall':
    case 'magnetic_anomaly':
    case 'static_haze':
    case 'solar_flare':
      return {
        droneFreqHz: Math.round(droneFreqHz * 1.15),
        subFreqHz,
        waveform: 'triangle',
        filterCutoffHz: 1120,
        droneGain: 0.038,
        noiseGain: 0.032,
        lfoRateHz: 0.78,
      };
    case 'dense_fog':
    case 'ash_fallout':
    case 'toxic_miasma':
    case 'frost_mist':
    case 'spore_bloom':
    case 'aurora_wind':
    case 'meteor_shower':
      return {
        droneFreqHz: Math.round(droneFreqHz * 0.9),
        subFreqHz: Math.round(subFreqHz * 0.9),
        waveform: 'sine',
        filterCutoffHz: 410,
        droneGain: 0.042,
        noiseGain: 0.026,
        lfoRateHz: 0.22,
      };
    case 'clear':
    default:
      return {
        droneFreqHz,
        subFreqHz,
        waveform,
        filterCutoffHz: 290,
        droneGain: 0.034,
        noiseGain: 0.014,
        lfoRateHz: 0.18,
      };
  }
}
