// Black and gold colours used across the app. Change them here.
export const colors = {
  bg: '#0A0A0A',        // screen background
  card: '#161616',      // cards, bars, inputs
  cardHigh: '#1C1A15',
  border: '#2C2A24',
  goldBorder: '#3A3120',
  gold: '#D4AF37',      // buttons, links, highlights
  goldLight: '#F3D98B',
  goldDeep: '#9C7A1E',
  goldSoft: '#2A2410',  // tinted backgrounds
  goldLine: '#5C4A1A',
  goldText: '#E8CF7A',
  onGold: '#0A0A0A',    // text on gold
  text: '#F3F0E6',
  muted: '#A39E8F',
  faint: '#7A766B',
  danger: '#F87171',
};

/** Gradients (top-left to bottom-right). */
export const gradients = {
  gold: ['#F7E3A1', '#D4AF37', '#A8841F'] as const,
  goldSoft: ['#3A3016', '#1E1A0E'] as const,
  card: ['#1E1B15', '#121212'] as const,
  screen: ['#17130A', '#0A0A0A', '#0A0A0A'] as const,
};

export const shadow = {
  gold: { shadowColor: '#D4AF37', shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  soft: { shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
};
