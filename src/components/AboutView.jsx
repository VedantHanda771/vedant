import { useState } from 'react'
import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { PROFILE } from '../data/profile'

export default function AboutView() {
  const [copied, setCopied] = useState(false)

  const handleCopyGithub = async () => {
    try {
      await navigator.clipboard.writeText(`https://github.com/${PROFILE.username}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Ignore clipboard permission errors
    }
  }

  return (
    <main className="page-view page-scroll">
      <div className="about-layout">
        <section aria-labelledby="about-heading">
          <span className="subpage-kicker">About</span>
          <h1 id="about-heading" className="subpage-heading">
            Building clean interfaces &amp; learning by shipping.
          </h1>

          <div className="about-prose" style={{ marginTop: 22 }}>
            {PROFILE.bioParagraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <blockquote className="about-quote">&ldquo;{PROFILE.quote}&rdquo;</blockquote>
        </section>

        <aside>
          <span className="subpage-kicker">Profiles &amp; Links</span>
          <div className="contact-list">
            {PROFILE.socials.map((social) => (
              <a
                key={social.id}
                href={social.url}
                target="_blank"
                rel="noreferrer noopener"
                className="contact-row"
              >
                <span className="contact-label">{social.label}</span>
                <span className="contact-handle">
                  {social.handle}
                  <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
                </span>
              </a>
            ))}
            <div className="contact-row">
              <span className="contact-label">Location</span>
              <span className="contact-handle">
                Chandigarh, {PROFILE.country}
              </span>
            </div>
          </div>

          <div style={{ marginTop: 24 }}>
            <button
              type="button"
              id="copy-github-btn"
              className="btn-minimal"
              onClick={handleCopyGithub}
            >
              {copied ? (
                <>
                  <Check size={12} strokeWidth={1.8} aria-hidden="true" /> Copied GitHub URL
                </>
              ) : (
                <>
                  <Copy size={12} strokeWidth={1.7} aria-hidden="true" /> Copy GitHub Profile
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </main>
  )
}
