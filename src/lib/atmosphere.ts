import { AtmospherePalette, AtmosphereConfig } from '../types';

export const ATMOSPHERE_PALETTES: Record<AtmospherePalette, AtmosphereConfig> = {
  cosmic_aurora: {
    id: 'cosmic_aurora',
    name: 'Cosmic Aurora',
    icon: '🌌',
    description: 'Midnight Navy base with Electric Sapphire, Aurora Emerald & deep indigo bloom.',
    colors: ['#4F8CFF', '#38BDF8', '#22E3A5'],
    bgBase: '#0B1220',
    orb1: 'rgba(79, 140, 255, 0.28)',
    orb2: 'rgba(34, 227, 165, 0.22)',
    orb3: 'rgba(99, 102, 241, 0.25)',
  },
  cyber_twilight: {
    id: 'cyber_twilight',
    name: 'Cyber Twilight',
    icon: '🔮',
    description: 'Deep Obsidian Plum with Electric Amethyst & Neon Pink glow.',
    colors: ['#C084FC', '#E879F9', '#F472B6'],
    bgBase: '#0F0A1C',
    orb1: 'rgba(192, 132, 252, 0.3)',
    orb2: 'rgba(244, 114, 182, 0.25)',
    orb3: 'rgba(147, 51, 234, 0.28)',
  },
  sunset_ember: {
    id: 'sunset_ember',
    name: 'Sunset Ember',
    icon: '🌅',
    description: 'Warm Twilight base with Golden Amber & Sunset Rose accents.',
    colors: ['#F59E0B', '#FB7185', '#E11D48'],
    bgBase: '#180D0E',
    orb1: 'rgba(245, 158, 11, 0.28)',
    orb2: 'rgba(251, 113, 133, 0.25)',
    orb3: 'rgba(225, 29, 72, 0.22)',
  },
  zen_forest: {
    id: 'zen_forest',
    name: 'Zen Forest',
    icon: '🌿',
    description: 'Deep Moss Obsidian with Lush Emerald & Mint Jade lighting.',
    colors: ['#10B981', '#34D399', '#059669'],
    bgBase: '#0A1612',
    orb1: 'rgba(16, 185, 129, 0.28)',
    orb2: 'rgba(52, 211, 153, 0.24)',
    orb3: 'rgba(5, 150, 105, 0.26)',
  },
  stealth_monolith: {
    id: 'stealth_monolith',
    name: 'Stealth Monolith',
    icon: '🧊',
    description: 'Frosted Titanium with Ice Blue & Platinum Slate radiance.',
    colors: ['#38BDF8', '#94A3B8', '#64748B'],
    bgBase: '#0E131F',
    orb1: 'rgba(56, 189, 248, 0.22)',
    orb2: 'rgba(148, 163, 184, 0.2)',
    orb3: 'rgba(30, 41, 59, 0.35)',
  },
  circadian_adaptive: {
    id: 'circadian_adaptive',
    name: 'Circadian Adaptive',
    icon: '☀️',
    description: 'Dynamically shifts grading with real-world solar time (Dawn, Zenith, Dusk, Night).',
    colors: ['#F59E0B', '#38BDF8', '#C084FC'],
    bgBase: '#0B1220',
    orb1: 'rgba(245, 158, 11, 0.25)',
    orb2: 'rgba(56, 189, 248, 0.22)',
    orb3: 'rgba(192, 132, 252, 0.24)',
  },
};

/**
 * Resolves Circadian Adaptive palette based on the current hour of day
 */
export function getActiveAtmosphereConfig(palette: AtmospherePalette): AtmosphereConfig {
  if (palette !== 'circadian_adaptive') {
    return ATMOSPHERE_PALETTES[palette] || ATMOSPHERE_PALETTES.cosmic_aurora;
  }

  const hour = new Date().getHours();

  // Dawn (05:00 - 11:00): Warm Sunset Ember feel
  if (hour >= 5 && hour < 11) {
    return {
      ...ATMOSPHERE_PALETTES.sunset_ember,
      id: 'circadian_adaptive',
      name: 'Circadian (Dawn Glow)',
      icon: '🌅',
    };
  }
  // Zenith (11:00 - 17:00): Crisp Stealth Ice feel
  if (hour >= 11 && hour < 17) {
    return {
      ...ATMOSPHERE_PALETTES.stealth_monolith,
      id: 'circadian_adaptive',
      name: 'Circadian (Zenith Light)',
      icon: '☀️',
    };
  }
  // Dusk (17:00 - 21:00): Cyber Twilight feel
  if (hour >= 17 && hour < 21) {
    return {
      ...ATMOSPHERE_PALETTES.cyber_twilight,
      id: 'circadian_adaptive',
      name: 'Circadian (Dusk Twilight)',
      icon: '🌆',
    };
  }
  // Night (21:00 - 05:00): Cosmic Aurora deep navy
  return {
    ...ATMOSPHERE_PALETTES.cosmic_aurora,
    id: 'circadian_adaptive',
    name: 'Circadian (Night Aurora)',
    icon: '🌌',
  };
}
