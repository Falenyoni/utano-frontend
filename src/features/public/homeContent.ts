export const publicSlides = [
  {
    image: '/clinic-welcome.webp',
    alt: 'A healthcare professional at a bright clinic reception',
    title: 'A smoother day at reception',
    description: 'Manage appointments, check-ins and the waiting room in one place.',
    position: '50% 72%',
  },
  {
    image: '/clinic-consultation.webp',
    alt: 'A doctor listening to a patient in a clinic consultation room',
    title: 'Connected clinical care',
    description: 'Bring patient history, triage, consultation notes and prescriptions together.',
    position: 'center',
  },
  {
    image: '/clinic-team.webp',
    alt: 'Clinic staff reviewing their work together at a computer',
    title: 'Stay on top of practice operations',
    description: 'Track billing, stock and practice activity from your workspace.',
    position: 'center',
  },
] as const

export function moveSlide(current: number, direction: number, total = publicSlides.length) {
  if (total <= 0) return 0
  return ((current + direction) % total + total) % total
}
