import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CalendarDays, ClipboardList, HeartPulse, ReceiptText, Package, ChartNoAxesCombined, UsersRound, ChevronLeft, ChevronRight, CheckCircle2, ShieldCheck, Menu, X, type LucideIcon } from 'lucide-react'
import { UtanoBrand } from '@/shared/components/UtanoBrand'
import { ThemeToggle } from '@/shared/components/ThemeToggle'
import { useAuth } from '@/shared/lib/auth/AuthContext'
import { publicSlides, moveSlide } from './homeContent'

const features: { icon: LucideIcon; title: string; description: string }[] = [
  { icon: CalendarDays, title: 'Appointments & waiting room', description: 'Schedule consultations, register walk-ins and see which patients are waiting or being seen.' },
  { icon: ClipboardList, title: 'Patient records', description: 'Keep demographics, contacts and medical history in an organised patient profile.' },
  { icon: HeartPulse, title: 'Clinical consultations', description: 'Record triage, clinical notes and prescriptions in a patient’s visit.' },
  { icon: ReceiptText, title: 'Billing & medical aid', description: 'Manage invoices, payments, outstanding balances and medical aid claim workflows.' },
  { icon: Package, title: 'Dispensary & inventory', description: 'Track prescriptions, stock movements, stock takes and low-stock items.' },
  { icon: ChartNoAxesCombined, title: 'Reporting & administration', description: 'Review practice activity, manage staff and configure permissions and branding.' },
]

const workflow = [
  { title: 'Reception', detail: 'Register a patient, book a visit and check them into the waiting room.' },
  { title: 'Clinical care', detail: 'Nurses and clinicians record triage, consult and document the visit.' },
  { title: 'Dispensary & billing', detail: 'Manage prescriptions, prepare invoices and record payments as appropriate.' },
]

const nav = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#workflow' },
  { label: 'About', href: '#about' },
]

function PhotoCarousel() {
  const [active, setActive] = useState(0)
  const slide = publicSlides[active]
  function navigate(direction: number) { setActive(index => moveSlide(index, direction)) }

  return (
    <section aria-roledescription="carousel" aria-label="Utano in your practice" className="home-carousel"
      onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          navigate(event.key === 'ArrowLeft' ? -1 : 1)
        }
      }}>
      <div className="home-carousel-photo" aria-live="off">
        {publicSlides.map((item, index) => (
          <img key={item.image} src={item.image} alt={index === active ? item.alt : ''}
            aria-hidden={index !== active} className={index === active ? 'home-slide active' : 'home-slide'}
            style={{ objectPosition: item.position }} fetchPriority={index === 0 ? 'high' : 'low'}
            decoding={index === 0 ? 'sync' : 'async'} />
        ))}
      </div>
      <div className="home-carousel-caption">
        <div className="min-w-0" aria-live="polite" aria-atomic="true">
          <h2>{slide.title}</h2>
          <p>{slide.description}</p>
        </div>
        <div className="home-carousel-controls">
          <div className="home-slider-dots" aria-label="Choose a slide">
            {publicSlides.map((item, index) => <button key={item.image} type="button"
              aria-label={'Show slide: ' + item.title} aria-current={active === index ? 'true' : undefined}
              className={active === index ? 'selected' : ''} onClick={() => setActive(index)} />)}
          </div>
          <button type="button" className="home-slider-arrow" onClick={() => navigate(-1)} aria-label="Previous slide"><ChevronLeft size={20} /></button>
          <button type="button" className="home-slider-arrow" onClick={() => navigate(1)} aria-label="Next slide"><ChevronRight size={20} /></button>
        </div>
      </div>
    </section>
  )
}

export function HomePage() {
  const { isAuthenticated } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const actionLink = isAuthenticated ? '/dashboard' : '/setup'
  const actionLabel = isAuthenticated ? 'Open workspace' : 'Start your free trial'
  useEffect(() => {
    const previousTitle = document.title
    document.title = 'Utano | Healthcare practice management'
    return () => { document.title = previousTitle }
  }, [])

  return (
    <div className="utano-home public-brand">
      <a href="#home-content" className="sr-only focus:not-sr-only home-skip">Skip to content</a>
      <header className="home-header">
        <div className="home-container home-header-inner">
          <Link to="/" aria-label="Utano home"><UtanoBrand /></Link>
          <nav aria-label="Main navigation" className="home-desktop-nav">
            {nav.map(item => <a key={item.href} href={item.href}>{item.label}</a>)}
          </nav>
          <div className="home-header-actions">
            <ThemeToggle />
            {isAuthenticated
              ? <Link to="/dashboard" className="home-btn home-btn-primary">Workspace</Link>
              : <><Link to="/login" className="home-sign-in">Sign in</Link><Link to="/setup" className="home-btn home-btn-primary home-header-trial">Free trial</Link></>}
            <button type="button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} aria-controls="home-mobile-menu"
              onClick={() => setMenuOpen(open => !open)} className="home-menu-button icon-button">{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
          </div>
        </div>
        {menuOpen && <nav id="home-mobile-menu" className="home-mobile-nav" aria-label="Mobile navigation">
          {nav.map(item => <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>{item.label}</a>)}
          {!isAuthenticated && <Link to="/setup" className="home-btn home-btn-primary">Start your free trial</Link>}
        </nav>}
      </header>

      <main id="home-content">
        <section className="home-hero home-container">
          <div className="home-hero-copy">
            <p className="home-kicker"><span /> Healthcare practice management</p>
            <h1>More time for patients.<br/><span>Less time on admin.</span></h1>
            <p className="home-lead">Utano brings your clinic’s daily operations together, from patient registration and consultations to billing and inventory. Give your team a clearer way to work.</p>
            <div className="home-cta-row">
              <Link to={actionLink} className="home-btn home-btn-primary">{actionLabel}</Link>
              <a href="#features" className="home-btn home-btn-secondary">Explore features</a>
            </div>
            {!isAuthenticated && <p className="home-trial-note"><CheckCircle2 size={16} aria-hidden="true"/> 30-day Professional trial. No card required.</p>}
          </div>
          <PhotoCarousel />
        </section>

        <section id="features" className="home-section home-feature-section">
          <div className="home-container">
            <div className="home-section-intro">
              <h2>One workspace for the whole practice.</h2>
              <p>Tools for receptionists, nurses, clinicians and administrators, built around the everyday work of a clinic.</p>
            </div>
            <div className="home-feature-grid">
              {features.map(({ icon: Icon, title, description }) => <article key={title} className="home-feature">
                <span className="home-feature-icon"><Icon size={24} strokeWidth={1.8} aria-hidden="true" /></span>
                <h3>{title}</h3><p>{description}</p>
              </article>)}
            </div>
          </div>
        </section>

        <section id="workflow" className="home-section home-container home-workflow">
          <div className="home-workflow-photo"><img src="/utano-team-7d4c6cff.webp" alt="Two clinic team members working together at a reception desk" loading="lazy" decoding="async"/></div>
          <div>
            <h2>From arrival to follow-up.</h2>
            <p className="home-section-description">Help your team coordinate the patient journey with the tools each person needs.</p>
            <ol className="home-workflow-steps">
              {workflow.map((step, index) => <li key={step.title}>
                <span className="home-step-number">{index + 1}</span>
                <div><h3>{step.title}</h3><p>{step.detail}</p></div>
              </li>)}
            </ol>
          </div>
        </section>

        <section id="about" className="home-about home-section">
          <div className="home-container home-about-inner">
            <div>
              <h2>Designed around your practice.</h2>
              <p>Utano is a practice management platform for healthcare teams. Each practice can manage its own staff, roles, workflows and visual identity within the platform.</p>
            </div>
            <div className="home-about-features">
              <div><ShieldCheck size={24}/><div><h3>Role-based access</h3><p>Configure staff permissions for the responsibilities in your practice.</p></div></div>
              <div><UsersRound size={24}/><div><h3>Practice-specific settings</h3><p>Manage practice details, your logo and colours in one workspace.</p></div></div>
            </div>
          </div>
        </section>

        <section className="home-container home-final">
          <div><h2>Ready to organise your practice?</h2><p>{isAuthenticated ? 'Your workspace is ready when you are.' : 'Register your practice and explore Utano with a 30-day Professional trial.'}</p></div>
          <Link to={actionLink} className="home-btn home-btn-primary">{actionLabel}</Link>
        </section>
      </main>
      <footer className="home-footer">
        <div className="home-container home-footer-inner">
          <Link to="/" aria-label="Utano home"><UtanoBrand /></Link>
          <p>&copy; {new Date().getFullYear()} Utano. Practice management.</p>
          <nav aria-label="Footer navigation"><a href="#features">Features</a><a href="#about">About</a><Link to={isAuthenticated ? '/dashboard' : '/login'}>{isAuthenticated ? 'Workspace' : 'Sign in'}</Link></nav>
        </div>
      </footer>
    </div>
  )
}
