export const publicSlides = [
  {
    image: '/utano-reception-6607261f.webp',
    alt: 'A receptionist assisting a patient at a clinic reception desk',
    title: 'A smoother patient check-in',
    description: 'Manage appointments, patient registration and the waiting room in one place.',
    position: 'center',
  },
  {
    image: '/utano-consultation-943c5abb.webp',
    alt: 'A doctor listening to a patient in a clinic consultation room',
    title: 'Connected clinical care',
    description: 'Bring patient history, triage, consultation notes and prescriptions together.',
    position: 'center',
  },
  {
    image: '/utano-team-7d4c6cff.webp',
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
