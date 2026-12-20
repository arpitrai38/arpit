import React, { useEffect, useMemo, useState } from 'react'
import arpitPhoto from './assets/arpit-rai.jpg'
import Chatbot from './Chatbot'
import AdminPanel from './components/AdminPanel'
import {
  DEFAULT_FEATURED_PROJECTS,
  DEFAULT_SELECTED_PROJECTS,
} from './data/defaultProjects'
import { subscribeToPortfolioProjects } from './services/projectsService'
import './App.css'

const work = [
[
'01',
'Responsive Websites',
'Fast, modern and user-friendly websites designed to create a strong online presence.',
],
[
'02',
'Full Stack Web Applications',
'Practical web applications with frontend, backend and database integration.',
],
[
'03',
'UI Implementation',
'Clean and responsive interfaces that provide a smooth experience across every screen.',
],
]

function renderHeadlineLines(text) {
  const lines = String(text || '').split('\n')
  return lines.map((line, idx) => (
    <React.Fragment key={`${line}-${idx}`}>
      {line}
      {idx < lines.length - 1 && <br />}
    </React.Fragment>
  ))
}

function App() {
  const [isNavOpen, setIsNavOpen] = useState(false)
  const [selectedProjects, setSelectedProjects] = useState(DEFAULT_SELECTED_PROJECTS)
  const [featuredProjects, setFeaturedProjects] = useState(DEFAULT_FEATURED_PROJECTS)
  const [isUsingDefaults, setIsUsingDefaults] = useState(true)
  const [dataError, setDataError] = useState('')
  const [isAdminOpen, setIsAdminOpen] = useState(() => {
    if (typeof window === 'undefined') return false
    const params = new URLSearchParams(window.location.search)
    return params.get('admin') === '1' || window.location.hash === '#admin'
  })

  useEffect(() => {
    const unsubscribe = subscribeToPortfolioProjects(
      ({ selected, featured, isUsingDefaults: usingDefaults }) => {
        setSelectedProjects(selected)
        setFeaturedProjects(featured)
        setIsUsingDefaults(usingDefaults)
        setDataError('')
      },
      (err) => {
        setDataError(err?.message || 'Unable to sync projects from Firebase.')
      },
    )
    return unsubscribe
  }, [])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'a') {
        event.preventDefault()
        setIsAdminOpen((prev) => !prev)
      } else if (event.key === 'Escape') {
        setIsAdminOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const uniqueProjectCount = useMemo(() => {
    const titles = [...selectedProjects, ...featuredProjects]
      .map((item) => String(item.title || '').trim().toLowerCase())
      .filter(Boolean)
    return Math.max(5, new Set(titles).size)
  }, [selectedProjects, featuredProjects])

  return (
    <div className="page dark">
      <div className="canvas">

        <header className="topbar">
          <a className="logo" href="#home" onClick={() => setIsNavOpen(false)}>
            <span>AR</span> Arpit Rai
          </a>

          <nav className="desktop-nav">
            <a className="selected" href="#home">Home</a>
            <a href="#featured">Featured</a>
            <a href="#portfolio">Portfolio</a>
            <a href="#about">About</a>
          </nav>

          <div className="top-actions">
            <a className="contact-button desktop-contact-btn" href="#contact">
              Contact me
            </a>

            {/* Hamburger Menu Button */}
            <button
              className={`hamburger-btn ${isNavOpen ? 'open' : ''}`}
              onClick={() => setIsNavOpen(!isNavOpen)}
              aria-label={isNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isNavOpen}
              id="hamburger-btn"
            >
              <span className="hamburger-bar bar-1"></span>
              <span className="hamburger-bar bar-2"></span>
              <span className="hamburger-bar bar-3"></span>
            </button>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        <div className={`mobile-nav-overlay ${isNavOpen ? 'active' : ''}`}>
          <div className="mobile-nav-backdrop" onClick={() => setIsNavOpen(false)}></div>
          <aside className="mobile-nav-drawer" aria-label="Mobile Navigation">
            <div className="mobile-drawer-header">
              <a className="logo" href="#home" onClick={() => setIsNavOpen(false)}>
                <span>AR</span> Arpit Rai
              </a>
              <button
                className="mobile-drawer-close"
                onClick={() => setIsNavOpen(false)}
                aria-label="Close menu"
              >
                ✕
              </button>
            </div>

            <nav className="mobile-drawer-links">
              <a href="#home" onClick={() => setIsNavOpen(false)}>
                <i>✦</i> Home
              </a>
              <a href="#featured" onClick={() => setIsNavOpen(false)}>
                <i>🚀</i> Featured Projects
              </a>
              <a href="#portfolio" onClick={() => setIsNavOpen(false)}>
                <i>💼</i> Selected Work
              </a>
              <a href="#about" onClick={() => setIsNavOpen(false)}>
                <i>👤</i> About Me
              </a>
              <a
                href="#contact"
                className="mobile-drawer-contact-btn"
                onClick={() => setIsNavOpen(false)}
              >
                Contact Me ↗
              </a>
            </nav>

            <div className="mobile-drawer-footer">
              <p>FIND ME ONLINE</p>
              <div className="mobile-drawer-socials">
                <a href="https://github.com/arpitrai38" target="_blank" rel="noreferrer">
                  GitHub ↗
                </a>
                <a href="https://www.linkedin.com/in/arpit-rai-002951292" target="_blank" rel="noreferrer">
                  LinkedIn ↗
                </a>
                <a href="tel:+919696725794">
                  +91 96967 25794
                </a>
              </div>
            </div>
          </aside>
        </div>

    <main>

      <section className="hero" id="home">
        <div className="hero-copy">
          <p className="hello">HELLO, I AM ARPIT RAI</p>

          <h1>
            Hello, I&apos;m
            <br />
            <span>Arpit Rai.</span>
          </h1>

          <p className="lead">
            Full stack web developer building modern, responsive and
            high-performance web applications for real people and businesses.
          </p>

          <div className="hero-buttons">
            <a className="blue-button" href="#contact">
              Hire me <b>↗</b>
            </a>

            <a className="plain-button" href="#portfolio">
              See portfolio <b>↓</b>
            </a>
          </div>
        </div>

        <div className="portrait-stage">
          <div className="spark s1">✦</div>
          <div className="spark s2">✦</div>

          <div className="portrait-shape"></div>

          <img src={arpitPhoto} alt="Arpit Rai" />

          <div className="availability">
            <i></i>
            <span>
              AVAILABLE FOR
              <br />
              <b>FREELANCE WORK</b>
            </span>
          </div>

          <div className="tech-chip chip-react">
            ⚛ Web Development
          </div>

          <div className="tech-chip chip-node">
            ⬡ Full Stack
          </div>
        </div>
      </section>

      <div className="social-row">
        <span>Find me online</span>

        <a
          href="https://github.com/arpitrai38"
          target="_blank"
          rel="noreferrer"
        >
          GitHub
        </a>

        <a
          href="https://www.linkedin.com/in/arpit-rai-002951292"
          target="_blank"
          rel="noreferrer"
        >
          LinkedIn
        </a>

        <a href="mailto:sadhanamarendra12@gmail.com">
          Email
        </a>

        <strong>Scroll to explore ↓</strong>
      </div>

      <section className="about-section" id="about">
        <div className="section-label">
          01
          <br />
          <span>ABOUT ME</span>
        </div>

        <div className="about-content">
          <h2>
            More than code.
            <br />
            <span>It's about impact.</span>
          </h2>

          <p>
            I'm Arpit, a freelance web developer who enjoys making the
            web simple, useful and memorable. From modern websites to
            complete web applications, I bring ideas to life with clean
            design and practical functionality.
          </p>

          <a className="text-arrow" href="#contact">
            Let's work together <b>↗</b>
          </a>
        </div>

        <div className="stats">
          <div>
            <strong>{uniqueProjectCount}<span>+</span></strong>
            <p>
              Featured
              <br />
              projects
            </p>
          </div>

          <div>
            <strong>Full</strong>
            <p>
              Stack web
              <br />
              development
            </p>
          </div>

          <div>
            <strong>100<span>%</span></strong>
            <p>
              Focus on
              <br />
              quality
            </p>
          </div>
        </div>
      </section>

      <section className="skills">
        <div className="skills-heading">
          <p>02 / MY TOOLKIT</p>

          <h2>
            Built with the
            <br />
            <span>right tools.</span>
          </h2>
        </div>

        <div className="skill-grid">
          <article>
            <i>⚛</i>
            <h3>Frontend</h3>
            <p>
              HTML, CSS, JavaScript, React and responsive UI development.
            </p>
          </article>

          <article>
            <i>⬡</i>
            <h3>Backend</h3>
            <p>
              Node.js, Express.js, PHP and backend web development.
            </p>
          </article>

          <article>
            <i>◈</i>
            <h3>Database</h3>
            <p>
              MySQL, MongoDB, SQL and database management.
            </p>
          </article>

          <article>
            <i>✦</i>
            <h3>Tools</h3>
            <p>
              Git, GitHub, VS Code, XAMPP and modern development tools.
            </p>
          </article>
        </div>
      </section>

      <section className="portfolio" id="portfolio">
        <div className="portfolio-title">
          <p>03 / SELECTED WORK</p>

          <h2>
            My <span>portfolio.</span>
          </h2>

          <a href="#contact">Have a project? ↗</a>
        </div>

        <div className="project-grid">
          {selectedProjects.map((project) => {
            const primaryUrl = project.liveUrl || project.codeUrl || '#contact'
            const isExternal = Boolean(project.liveUrl || project.codeUrl)

            return (
              <article
                className={`project-card ${project.theme || 'p-one'}`}
                key={project.id || project.title}
              >
                <a
                  href={primaryUrl}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  className="mock-link"
                  title={`Open ${project.title}`}
                >
                  <div className="project-mock">
                    <span>{project.mockTag || 'PROJECT'}</span>

                    <b>{renderHeadlineLines(project.mockHeadline || project.title)}</b>

                    <i></i>
                    <i></i>
                    <i></i>
                  </div>
                </a>

                <h3>
                  <a
                    href={primaryUrl}
                    target={isExternal ? '_blank' : undefined}
                    rel={isExternal ? 'noopener noreferrer' : undefined}
                    className="project-title-link"
                    title={`Open ${project.title}`}
                  >
                    {project.title} <span className="title-arrow">↗</span>
                  </a>
                </h3>
                <p>{project.tech}</p>

                <div className="card-actions">
                  {project.liveUrl ? (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="card-live-btn"
                      title={`Open ${project.title} live demo`}
                    >
                      <i className="live-indicator"></i> Live Demo ↗
                    </a>
                  ) : (
                    <a
                      href="#contact"
                      className="card-live-btn"
                      title={`Request demo for ${project.title}`}
                    >
                      Request Demo ↗
                    </a>
                  )}
                  {project.codeUrl && (
                    <a
                      href={project.codeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="card-code-btn"
                      title={`View ${project.title} source code on GitHub`}
                    >
                      Code ↗
                    </a>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="featured-projects" id="featured">
        <div className="featured-heading">
          <p>04 / FEATURED PROJECTS</p>

          <h2>
            Systems built for
            <br />
            <span>real-world work.</span>
          </h2>
        </div>

        <div className="featured-grid">

          {featuredProjects.map((project, index) => {
            const displayNumber = project.number || String(index + 1).padStart(2, '0')
            const cardType = project.type || 'custom'
            const themeClass = cardType === 'custom' ? (project.theme || 'theme-ocean') : ''

            return (
              <article
                className={`featured-card ${cardType} ${themeClass}`.trim()}
                key={project.id || `${displayNumber}-${project.title}`}
              >
                <div className="featured-visual">
                  {cardType === 'gym' && (
                    <>
                      <div className="visual-top">
                        <span>{project.visualTag || 'GYM / PLATFORM ERP'}</span>
                        {project.liveUrl && (
                          <span className="live-pill">
                            <i className="pulse-dot"></i> Live Demo
                          </span>
                        )}
                      </div>

                      <div className="gym-badge">
                        <div className="gym-icon">🏋️</div>
                        <div>
                          <b>{project.visualTitle || 'Member Portal & ERP'}</b>
                          <small>{project.visualSubtitle || 'Active Memberships · Live Tracking'}</small>
                        </div>
                      </div>

                      <div className="gym-stats-row">
                        {(project.visualChips?.length ? project.visualChips : ['Cardio & Strength', 'Auto-Renew', 'Fee Billing']).map((chip) => (
                          <small key={chip}>{chip}</small>
                        ))}
                      </div>
                    </>
                  )}

                  {cardType === 'grievance' && (
                    <>
                      <div className="visual-top">
                        <span>{project.visualTag || 'GRS / GRIEVANCE PORTAL'}</span>
                        {project.liveUrl && (
                          <span className="live-pill">
                            <i className="pulse-dot"></i> Live Demo
                          </span>
                        )}
                      </div>

                      <div className="complaint-row">
                        <i></i>
                        <b>{project.visualTitle || 'Submit & Track Grievance'}</b>
                      </div>

                      <div className="status-row">
                        {(project.visualChips?.length ? project.visualChips : ['In review', 'Resolved', 'Role Access']).map((chip) => (
                          <small key={chip}>{chip}</small>
                        ))}
                      </div>
                    </>
                  )}

                  {cardType === 'erp' && (
                    <>
                      <div className="visual-top">
                        <span>{project.visualTag || 'COLLEGE / ERP SYSTEM'}</span>
                        <span className="erp-pill">Enterprise</span>
                      </div>

                      <div className="erp-side">
                        <b>{project.visualTitle || 'ERP'}</b>
                        <small>{project.visualSubtitle || 'Management System'}</small>
                      </div>

                      <div className="erp-table">
                        <i></i>
                        <i></i>
                        <i></i>
                        <i></i>
                      </div>
                    </>
                  )}

                  {cardType !== 'gym' && cardType !== 'grievance' && cardType !== 'erp' && (
                    <>
                      <div className="visual-top">
                        <span>{project.visualTag || 'FEATURED / PROJECT'}</span>
                        {project.liveUrl ? (
                          <span className="live-pill">
                            <i className="pulse-dot"></i> Live Demo
                          </span>
                        ) : (
                          <span className="erp-pill">Project</span>
                        )}
                      </div>

                      <div className="custom-banner-card">
                        <b>{project.visualTitle || project.title}</b>
                        <small>{project.visualSubtitle || project.badge || project.tech}</small>
                      </div>

                      {project.visualChips?.length > 0 && (
                        <div className="custom-banner-chips">
                          {project.visualChips.map((chip) => (
                            <small key={chip}>{chip}</small>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div className="featured-content">
                  <div className="project-header-row">
                    <p className="project-number">
                      PROJECT {displayNumber}
                    </p>
                    {project.badge && (
                      <span className="project-badge">{project.badge}</span>
                    )}
                  </div>

                  <h3>
                    {project.liveUrl ? (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="project-title-link"
                        title={`Open ${project.title} live demo in a new tab`}
                      >
                        {project.title} <span className="title-arrow">↗</span>
                      </a>
                    ) : (
                      project.title
                    )}
                  </h3>

                  <p>{project.description}</p>

                  {Array.isArray(project.features) && project.features.length > 0 && (
                    <ul>
                      {project.features.map((feature) => (
                        <li key={feature}>{feature}</li>
                      ))}
                    </ul>
                  )}

                  <p className="stack">
                    <b>TECHNOLOGIES</b> {project.tech}
                  </p>

                  <div className="project-actions">
                    {project.liveUrl ? (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="action-live-btn"
                        id={`live-demo-${displayNumber}`}
                        title={`Open ${project.title} live demo in a new tab`}
                      >
                        <i className="live-indicator"></i>
                        Live Demo ↗
                      </a>
                    ) : (
                      <a
                        href="#contact"
                        className="action-contact-btn"
                        id={`contact-demo-${displayNumber}`}
                      >
                        Request Demo ↗
                      </a>
                    )}

                    {project.liveUrl ? (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="action-sub-btn"
                      >
                        View Live App
                      </a>
                    ) : (
                      <a href="#contact" className="action-sub-btn">
                        View Details
                      </a>
                    )}

                    {project.codeUrl && (
                      <a
                        href={project.codeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="action-sub-btn"
                        title={`View ${project.title} source code on GitHub`}
                      >
                        View Code ↗
                      </a>
                    )}
                  </div>
                </div>
              </article>
            )
          })}

        </div>
      </section>

      <section className="services">
        <div className="services-title">
          <p>05 / HOW I CAN HELP</p>

          <h2>
            Let's build your
            <br />
            <span>next great thing.</span>
          </h2>
        </div>

        <div className="service-list">
          {work.map(([number, title, text]) => (
            <article key={number}>
              <span>{number}</span>

              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>

              <b>↗</b>
            </article>
          ))}
        </div>
      </section>

    </main>

    <footer id="contact">
      <p>HAVE A PROJECT IN MIND?</p>

      <h2>
        Let's make it
        <br />
        <span>happen.</span>
      </h2>

      <a
        className="footer-email"
        href="mailto:sadhanamarendra12@gmail.com"
      >
        sadhanamarendra12@gmail.com ↗
      </a>

      <a
        className="footer-phone"
        href="tel:+919696725794"
      >
        +91 96967 25794
      </a>

      <div>
        <span>© 2026 ARPIT RAI</span>
        <span>FREELANCE WEB DEVELOPER · INDIA</span>
        <div className="footer-bottom-links">
          <button
            type="button"
            className="footer-admin-btn"
            onClick={() => setIsAdminOpen(true)}
            title="Manage portfolio projects (Ctrl + Shift + A)"
          >
            Admin
          </button>
          <a href="#home">Back to top ↑</a>
        </div>
      </div>
    </footer>

    <Chatbot />
    <AdminPanel
      isOpen={isAdminOpen}
      onClose={() => setIsAdminOpen(false)}
      selectedProjects={selectedProjects}
      featuredProjects={featuredProjects}
      isUsingDefaults={isUsingDefaults}
      dataError={dataError}
    />
  </div>
</div>

)
}

export default App
