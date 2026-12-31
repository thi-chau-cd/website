'use client'
import { cv, education, itemById, me, SITE_URL, skills, type IconName } from '@/lib/content'
import { useTet } from '@/lib/season'
import './career.css'
import { ContactForm } from './ContactForm'

/** Pictures of our own 3D models; scripts/render-icons.mjs draws them. */
const ICON: Record<IconName, string> = {
  bag: '/icons/bag.webp', bell: '/icons/bell.webp', briefcase: '/icons/briefcase.webp', cap: '/icons/cap.webp', chat: '/icons/chat.webp',
  clipboard: '/icons/clipboard.webp', database: '/icons/database.webp', flask: '/icons/flask.webp', gear: '/icons/gear.webp', house: '/icons/house.webp',
  magnifier: '/icons/magnifier.webp', mail: '/icons/mail.webp', robot: '/icons/robot.webp', shield: '/icons/shield.webp', sparkle: '/icons/sparkle.webp', window: '/icons/window.webp',
}
const Icon = ({ name, size }: { name: IconName; size: number }) => <img className="icon" src={ICON[name]} width={size} height={size} alt="" />
const Tick = () => (
  <svg className="tick" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <rect x="2" y="3" width="18" height="18" rx="5" /><path d="M6.5 12l4 4.5L21 4" pathLength="1" />
  </svg>
)
const Ticks = ({ points }: { points: string[] }) => <ul className="ticks">{points.map((p) => <li key={p}><Tick />{p}</li>)}</ul>

const TABS = [['skills', 'Skills'], ['experience', 'Experience'], ['method', 'How I test'], ['education', 'Education'], ['contact', 'Contact']]
const STEPS: Record<string, IconName> = { Plan: 'clipboard', Design: 'flask', Run: 'robot', 'Sign off': 'shield' }

export function Career({ demo }: { demo?: boolean }) {
  const tet = useTet()
  const method = itemById.checklist
  return (
    <div className="career">
      <div className="sky" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <i key={i} />)}</div>
      <p className="back"><a href={SITE_URL}>Back to the 3D stage</a></p>
      <main className="board">
        <div className="clip" aria-hidden="true"><i /></div>
        <nav className="tabs" aria-label="Sections">{TABS.map(([id, name]) => <a key={id} href={`#${id}`}>{name}</a>)}</nav>
        <div className="paper">
          <header className="top">
            <div>
              <h1>{me.name}</h1>
              <p className="role">{me.role}</p>
              <p className="intro">
                10+ years of testing across health insurance, regulated messaging and digital platforms. I test UI, APIs and databases, and I check complex business rules against the source data.
              </p>
              <dl className="card">
                <div><dt>Full name</dt><dd>{me.fullName}</dd></div>
                <div><dt>Based in</dt><dd>{me.city}</dd></div>
                <div><dt>Email</dt><dd><a href={`mailto:${me.email}`}>{me.email}</a></dd></div>
                <div><dt>Status</dt><dd><b>Open to work</b></dd></div>
              </dl>
              <p className="acts">
                <a className="main" href="#contact">Write to me</a>
                {!demo && <button onClick={() => print()}>Print or save as PDF</button>}
              </p>
            </div>
            <img className="thi" src={tet ? '/icons/thi-wave-tet.webp' : '/icons/thi-wave.webp'} alt="Thi as a cartoon character with long hair and glasses, waving" />
          </header>

          <section id="skills">
            <h2><Icon name="magnifier" size={72} />What I bring</h2>
            <div className="skills">
              {skills.map((s) => <article key={s.name}><Icon name={s.icon} size={84} /><h3>{s.name}</h3><Ticks points={s.points} /></article>)}
            </div>
          </section>

          <section id="experience">
            <h2><Icon name="briefcase" size={72} />Where I have worked</h2>
            <ol className="path">
              {cv.map((j) => (
                <li key={j.company + j.dates}>
                  <Icon name={j.icon} size={76} />
                  <div>
                    <h3>{j.company}</h3>
                    <p className="when">{j.role}, <span>{j.dates}</span></p>
                    <p className="about">{j.about}</p>
                    <Ticks points={j.points} />
                    {j.ai && <div className="ai"><Icon name="sparkle" size={52} /><h4>AI-assisted QA and automation</h4><Ticks points={j.ai} /></div>}
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section id="method">
            <h2><Icon name="clipboard" size={72} />{method.title}</h2>
            <p className="say">{method.lead}</p>
            <ol className="steps">
              {method.list!.map((l) => <li key={l.term}><Icon name={STEPS[l.term]} size={76} /><h3>{l.term}</h3><p>{l.text}</p></li>)}
            </ol>
          </section>

          <section id="education">
            <h2><Icon name="cap" size={72} />Education</h2>
            <ul className="study">{education.map((e) => <li key={e.name}><h3>{e.name}</h3><p>{e.place}</p></li>)}</ul>
          </section>

          <section id="contact">
            <h2><Icon name="mail" size={72} />Write to me</h2>
            <div className="write">
              <div>
                <p>Hiring for a team that cares whether it really works? Tell me about it. References are available on request.</p>
                <img src={tet ? '/icons/thi-check-tet.webp' : '/icons/thi-check.webp'} alt="" />
              </div>
              <div><ContactForm demo={demo} /></div>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
