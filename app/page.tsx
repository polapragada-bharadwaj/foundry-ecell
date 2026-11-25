import Link from 'next/link'
import Image from 'next/image'
import Navbar from '@/components/common/Navbar'
import Footer from '@/components/common/Footer'
import Arrow from '@/components/common/Arrow'
import EventList from '@/components/landing/EventList'
import RoleIndex from '@/components/landing/RoleIndex'
import ScrollReveal from '@/components/landing/ScrollReveal'
import './landing.css'

const pillars = [
  { t: 'Build entrepreneurial thinking', d: 'Competitions and challenges that encourage initiative, problem-solving and new ideas.' },
  { t: 'Bring industry closer to campus', d: 'Conversations with founders, investors and practitioners who share real experiences.' },
  { t: 'Turn connections into action', d: 'Opportunities to pitch, collaborate, learn, mentor and work on real business problems.' },
]

const steps = [
  { t: 'Start with your goal', d: 'Choose your stakeholder journey and tell us whether you need a mentor, a project, talent, a session or a partner.' },
  { t: 'See relevant opportunities', d: 'Browse curated opportunities, faculty and people profiles, live projects and sessions.' },
  { t: 'Take action and keep track', d: 'Register, request a demo or meeting, apply to a project and follow the collaboration from first request to outcome.' },
]

const partners = ['DECATHLON', 'Pizza Hut', 'HULT PRIZE', 'TRACXN']

export default function LandingPage() {
  return (
    <div className="landing">
      <Navbar />

      <main>
        {/* ── Hero ── */}
        <section className="hero">
          <div className="container">
            <div className="hero-band">
              <div className="hero-copy">
                <h1 className="l-h1 hero-title">
                  <span className="line"><span>Ideas deserve</span></span>
                  <span className="line"><em>a place to grow.</em></span>
                </h1>
                <p className="l-lead hero-lead">
                  E-Cell at IIM Tiruchirappalli is an academic club that brings entrepreneurship to life on
                  campus. Through startup competitions, pitch events, industry conversations and student-led
                  ventures, we create opportunities for people to explore ideas, learn from practitioners and
                  take the next step towards building something meaningful.
                </p>
                <div className="hero-actions">
                  <a href="#network" className="btn btn-gold">
                    Explore the E-Cell network <Arrow />
                  </a>
                  <a href="#events" className="btn btn-ghost">
                    Discover what we do <Arrow direction="down" />
                  </a>
                </div>
              </div>

              <figure className="hero-photo" aria-hidden="true">
                <Image
                  src="/brand/campus-academic-block.jpg"
                  alt=""
                  width={2000}
                  height={907}
                  priority
                  sizes="100vw"
                />
              </figure>
            </div>

            <ul className="hero-points">
              <li>Learn from founders and investors</li>
              <li>Put ideas to the test</li>
              <li>Build meaningful collaborations</li>
            </ul>
          </div>
        </section>

        {/* ── About ── */}
        <section id="about" className="l-section l-section--white">
          <div className="container about">
            <div>
              <h2 className="l-h2" data-reveal="mask">Entrepreneurship, experienced beyond the classroom.</h2>
              <p className="l-lead" data-reveal="rise" style={{ '--delay': '120ms' } as React.CSSProperties}>
                We create spaces where students can test ideas, engage with industry, learn directly from
                people building businesses and connect with the startup ecosystem.
              </p>
            </div>
            <ul className="pillars" data-reveal="stagger">
              {pillars.map((p, i) => (
                <li key={p.t} className="pillar" style={{ '--i': i } as React.CSSProperties}>
                  <h3 className="l-h3">{p.t}</h3>
                  <p className="l-body">{p.d}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Events ── */}
        <section id="events" className="l-section">
          <div className="container">
            <div className="l-head">
              <h2 className="l-h2" data-reveal="mask">
                Ideas take the stage.<br />
                <em>Business meets ambition.</em>
              </h2>
              <p className="l-lead" data-reveal="rise" style={{ '--delay': '120ms' } as React.CSSProperties}>
                Our flagship initiatives bring together aspiring entrepreneurs, established businesses and the
                wider IIM Trichy community.
              </p>
            </div>
            <EventList />
          </div>
        </section>

        {/* ── Reach: the navy peak of the page ── */}
        <section className="inverse reach">
          <div className="container">
            <h2 className="l-h2" data-reveal="mask">A community that shows up.</h2>
            <ReachStatement />
            <dl className="partners" data-reveal="rise">
              <dt>Past partners</dt>
              {partners.map(p => (
                <dd key={p}>{p}</dd>
              ))}
            </dl>
          </div>
        </section>

        {/* ── Roles ── */}
        <section id="network" className="l-section">
          <div className="container">
            <div className="l-head">
              <h2 className="l-h2" data-reveal="mask">What brings you to the network?</h2>
              <p className="l-lead" data-reveal="rise" style={{ '--delay': '120ms' } as React.CSSProperties}>
                Choose the role that best describes you. Each dashboard is tailored to your goals.
              </p>
            </div>
            <RoleIndex />
          </div>
        </section>

        {/* ── How it works ── */}
        <section className="l-section l-section--white">
          <div className="container">
            <div className="l-head">
              <h2 className="l-h2" data-reveal="mask">More than a directory. A route to collaboration.</h2>
              <p className="l-lead" data-reveal="rise" style={{ '--delay': '120ms' } as React.CSSProperties}>
                Move from a broad intention to a relevant person, a specific opportunity and a clear next step.
              </p>
            </div>
            <ol className="steps" data-reveal="stagger">
              {steps.map((s, i) => (
                <li key={s.t} className="step" style={{ '--i': i } as React.CSSProperties}>
                  <span className="step-num">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="l-h3">{s.t}</h3>
                  <p className="l-body">{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ── Closing ── */}
        <section className="l-section">
          <div className="container closing">
            <h2 className="l-h2" data-reveal="mask">
              Bring an idea, a challenge <em>or an opportunity.</em>
            </h2>
            <div>
              <p className="l-lead" data-reveal="rise" style={{ '--delay': '120ms' } as React.CSSProperties}>
                Work with the IIM Trichy E-Cell community through an event partnership, a business challenge, a
                learning session or a meaningful collaboration.
              </p>
              <div className="closing-actions" data-reveal="rise" style={{ '--delay': '200ms' } as React.CSSProperties}>
                <Link href="/register" className="btn btn-primary">
                  Join the network <Arrow />
                </Link>
                <Link href="/opportunities" className="btn btn-ghost">
                  Browse opportunities
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <ScrollReveal />
    </div>
  )
}

// The reach statement lights up word by word as it scrolls through the
// viewport (CSS scroll-driven animation; static where unsupported).
const REACH: Array<string | { figure: string }> = [
  'Across', 'past', 'editions,', 'our', 'events', 'have', 'drawn', { figure: '5,000+' }, 'festival', 'visitors,',
  { figure: '1,340+' }, 'registrations', 'and', { figure: '95,000+' }, 'digital', 'views', 'and', 'impressions.',
]

function ReachStatement() {
  const n = REACH.length - 1
  return (
    <p className="reach-statement scrub">
      {REACH.map((w, i) => {
        const style = { '--p': i / n } as React.CSSProperties
        return typeof w === 'string'
          ? <span key={i} className="w" style={style}>{w} </span>
          : <strong key={i} className="w" style={style}>{w.figure} </strong>
      })}
    </p>
  )
}
