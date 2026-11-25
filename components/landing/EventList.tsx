// E-Cell's flagship initiatives as an editorial list: the event name leads,
// its evidence (a figure where one exists) sits on the right in the accent serif.

type Proof = { figure?: string; text: string }

const events: Array<{
  name: string
  sub: string
  tags: string[]
  desc: string
  proof: Proof
}> = [
  {
    name: 'Ashwamedha',
    sub: 'National Startup Pitch Event',
    tags: ['Flagship', 'Startup pitching', '8th edition+'],
    desc: 'A national stage for ambitious startups. Our flagship pitch event gives startups a platform to present their ideas, business models and growth ambitions.',
    proof: { figure: '403', text: 'startup teams participated in the last edition' },
  },
  {
    name: 'X-Caliber',
    sub: 'National Business Case Competition',
    tags: ['Case challenge', 'National'],
    desc: 'A national case competition where a partner company can bring a real challenge for participants to analyse and solve.',
    proof: { figure: '899', text: 'team registrations in the last edition' },
  },
  {
    name: 'Shark Tank 6.0',
    sub: 'Student Startup Pitch Event',
    tags: ['Student ventures', 'Pitching'],
    desc: 'A platform for student entrepreneurs to pitch their ventures, receive feedback and put their ideas in front of business leaders and founders.',
    proof: { text: 'Pitch your idea, get challenged, learn from experienced judges.' },
  },
  {
    name: 'Guest Lectures',
    sub: 'Founders · Investors · Operators',
    tags: ['Industry connect', 'Knowledge sessions'],
    desc: 'We host conversations with founders and investors, bringing first-hand perspectives on entrepreneurship. Past guests include Nikhil Kamath, Co-founder of Zerodha.',
    proof: { text: 'Real stories, lessons and perspectives from the startup ecosystem.' },
  },
  {
    name: 'E-Carnival',
    sub: 'Campus Marketplace',
    tags: ['Campus community', 'One evening'],
    desc: 'E-Carnival brings stalls, student businesses and the campus community together in a lively marketplace that celebrates creativity and enterprise.',
    proof: { figure: '1,500+', text: 'visitors and 25+ stalls in one evening' },
  },
]

export default function EventList() {
  return (
    <ul className="events">
      {events.map(e => (
        <li key={e.name} className="event" data-reveal="rise">
          <div>
            <h3 className="event-name">{e.name}</h3>
            <p className="event-sub">{e.sub}</p>
            <div className="event-tags">
              {e.tags.map(t => (
                <span key={t} className="tag">{t}</span>
              ))}
            </div>
          </div>
          <p className="l-body">{e.desc}</p>
          <div className={`event-proof${e.proof.figure ? '' : ' event-proof--quote'}`}>
            {e.proof.figure && <span className="event-figure" data-count={e.proof.figure}>{e.proof.figure}</span>}
            <span className="event-proof-text">{e.proof.text}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}
