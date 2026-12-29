import { ArrowUpRight } from 'lucide-react'
import { PROFILE } from '../data/profile'

export default function WorkView() {
  return (
    <main className="page-view page-scroll">
      <div className="work-layout">
        <aside>
          <span className="subpage-kicker">Stack &amp; Focus</span>
          <div className="stack-list">
            {PROFILE.skillGroups.map((group) => (
              <div key={group.period} className="stack-entry">
                <span className="entry-meta">{group.period}</span>
                <h2 className="entry-title">{group.title}</h2>
                <p className="entry-desc">{group.summary}</p>
                <div className="tag-row">
                  {group.tags.map((tag) => (
                    <span key={tag} className="tag-chip">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="milestone-list">
            <span className="subpage-kicker" style={{ marginBottom: 4 }}>Highlights</span>
            {PROFILE.milestones.map((item) => (
              <a
                key={item.label}
                href={item.url}
                target="_blank"
                rel="noreferrer noopener"
                className="milestone-item"
              >
                <span className="entry-meta">{item.label}</span>
                <div className="entry-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                  {item.title}
                  <ArrowUpRight size={12} strokeWidth={1.6} aria-hidden="true" />
                </div>
                <p className="entry-desc" style={{ marginTop: 2 }}>{item.note}</p>
              </a>
            ))}
          </div>
        </aside>

        <section aria-labelledby="selected-works-heading">
          <span id="selected-works-heading" className="subpage-kicker">
            Selected Works ({PROFILE.selectedWorks.length})
          </span>

          <div className="works-list">
            {PROFILE.selectedWorks.map((project) => (
              <article key={project.index} className="work-item">
                <div className="work-item-top">
                  <div className="work-meta-left">
                    <span className="work-index">{project.index}</span>
                    <span className="work-stack">{project.stack}</span>
                  </div>
                  <span className="work-year">{project.year}</span>
                </div>

                <h3 className="work-title">{project.title}</h3>
                <p className="work-summary">{project.summary}</p>

                <div className="work-links">
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="work-link"
                    >
                      Live Demo <ArrowUpRight size={11} strokeWidth={1.7} aria-hidden="true" />
                    </a>
                  )}
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="work-link"
                  >
                    Source <ArrowUpRight size={11} strokeWidth={1.7} aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
