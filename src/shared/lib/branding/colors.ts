export const DEFAULT_PRIMARY = '#0f766e'

function luminance(hex: string) {
  const channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  return channels.map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
    .reduce((total, channel, i) => total + channel * [0.2126, 0.7152, 0.0722][i], 0)
}

// Keep a white action label readable for arbitrary tenant colours.
export function accessiblePrimary(value?: string | null) {
  const input = value && /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : DEFAULT_PRIMARY
  const rgb = [1, 3, 5].map(i => parseInt(input.slice(i, i + 2), 16))
  for (let factor = 1; factor >= 0; factor -= 0.025) {
    const candidate = '#' + rgb.map(c => Math.round(c * factor).toString(16).padStart(2, '0')).join('')
    if (1.05 / (luminance(candidate) + 0.05) >= 4.5) return candidate
  }
  return DEFAULT_PRIMARY
}

export function applyBrandingVars(primaryColor?: string | null) {
  document.documentElement.style.setProperty('--color-primary', accessiblePrimary(primaryColor))
}
