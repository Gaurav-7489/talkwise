import Link from "next/link";
import {
  BookOpen,
  MessageCircle,
  Mic,
  Video,
  Search,
  Users,
  ShieldCheck,
  Hand,
  Check,
  Lightbulb,
  Code2,
} from "lucide-react";
import { Logo, Enter } from "@/components/ui";
export default function Home() {
  return (
    <>
      <header className="site-nav">
        <div className="container">
          <Logo />
          <nav aria-label="Main navigation">
            <a href="#how-it-works">How it works</a>
            <a href="#ways-to-learn">Ways to learn</a>
            <a href="#community">Our community</a>
          </nav>
          <div className="auth-links">
            <Link href="/login" className="btn ghost">
              Log in
            </Link>
            <Link href="/register" className="btn">
              Get started
            </Link>
          </div>
        </div>
      </header>
      <main id="main">
        <div className="container">
          <section className="hero">
            <Enter className="hero-copy">
              <span className="eyebrow">A space for curious minds</span>
              <h1>
                Big questions.
                <br />
                <em>Better together.</em>
              </h1>
              <p>
                Some things click when you talk them through. Find someone who
                knows your topic, ask the question, and learn together.
              </p>
              <div className="row wrap">
                <Link href="/register" className="btn">
                  Start learning
                </Link>
                <Link href="/register?role=helper" className="btn secondary">
                  Become a helper
                </Link>
              </div>
              <div className="hero-note">
                <Users size={17} />
                <span>People helping people. One conversation at a time.</span>
              </div>
            </Enter>
            <Enter>
              <figure className="hero-art">
                <div className="art-top">
                  <span className="row">
                    <BookOpen size={17} /> A moment of understanding
                  </span>
                  <strong>peer to peer</strong>
                </div>
                <div className="lesson-card">
                  <div className="row between">
                    <span className="eyebrow">Let’s talk about</span>
                    <span className="pill purple">
                      <Code2 size={13} /> JavaScript
                    </span>
                  </div>
                  <h3>
                    “How does recursion
                    <br />
                    actually work?”
                  </h3>
                  <p className="muted small">
                    Break it down. Find the pattern.
                  </p>
                  <div className="code-idea">
                    <span className="code-step">f(3)</span>
                    <span>·</span>
                    <span className="code-step">f(2)</span>
                    <span>·</span>
                    <span className="code-step emphasis">f(1)</span>
                  </div>
                </div>
                <div className="art-reply">
                  <span className="row">
                    <Lightbulb size={19} />
                    <strong>“Oh, now that makes sense.”</strong>
                  </span>
                </div>
                <figcaption className="art-caption">
                  An illustration of the kind of clarity we’re here for.
                </figcaption>
              </figure>
            </Enter>
          </section>
          <div className="promise-strip">
            <p>A little conversation. A lot of clarity.</p>
            <div className="row">
              <span className="row">
                <MessageCircle size={17} />
                Text it through
              </span>
              <span className="row">
                <Mic size={17} />
                Talk it out
              </span>
              <span className="row">
                <Video size={17} />
                Show your thinking
              </span>
            </div>
          </div>
          <section id="how-it-works" className="landing-section">
            <div className="section-head">
              <div>
                <span className="eyebrow">From stuck to understood</span>
                <h2>
                  The next step is
                  <br />a conversation.
                </h2>
              </div>
              <p>
                You don’t need the perfect question.
                <br />
                Just a topic you want to understand.
              </p>
            </div>
            <div className="grid3">
              <div className="step">
                <div className="step-icon">
                  <Search size={22} />
                </div>
                <h3>Find your topic</h3>
                <p>
                  Choose what you’re curious about, whether you want to learn or
                  help, and how you’d like to connect.
                </p>
              </div>
              <div className="step">
                <div className="step-icon">
                  <Users size={22} />
                </div>
                <h3>Meet a helpful mind</h3>
                <p>
                  Explore helpers or join the matching queue. Connect with
                  someone available for your topic and mode.
                </p>
              </div>
              <div className="step">
                <div className="step-icon">
                  <Lightbulb size={22} />
                </div>
                <h3>Make it click</h3>
                <p>
                  Work through your question together in a learning room, then
                  share a little feedback when you’re done.
                </p>
              </div>
            </div>
          </section>
          <section
            id="ways-to-learn"
            className="landing-section"
            style={{ paddingTop: 0 }}
          >
            <div className="section-head">
              <div>
                <span className="eyebrow">
                  Your question. Your comfort zone.
                </span>
                <h2>
                  There’s more than
                  <br />
                  one way to learn.
                </h2>
              </div>
              <p>
                Choose the format that works for you and your learning partner.
              </p>
            </div>
            <div className="mode-grid">
              <div className="mode-card">
                <MessageCircle size={27} />
                <h3>Find the right words.</h3>
                <p>
                  Take your time with text. Explain your question, share an
                  example, and keep the conversation for later.
                </p>
                <span className="pill">Text chat</span>
              </div>
              <div className="mode-card">
                <Mic size={27} />
                <h3>Talk it through.</h3>
                <p>
                  Work through the tricky parts in a voice conversation with
                  your learning partner.
                </p>
                <span className="pill">Voice · when enabled</span>
              </div>
              <div className="mode-card">
                <Video size={27} />
                <h3>Learn face to face.</h3>
                <p>
                  Put a face to the conversation. Explain, listen, and build
                  understanding together on video.
                </p>
                <span className="pill">Video · when enabled</span>
              </div>
            </div>
          </section>
          <section id="community" className="safety">
            <div>
              <span className="eyebrow">A community with care</span>
              <h2>
                Be curious.
                <br />
                Be kind. Be yourself.
              </h2>
              <p>
                You can be a learner on one topic and a helper on another. Every
                good question and patient explanation belongs here.
              </p>
            </div>
            <div className="safety-items">
              <div className="safety-item">
                <ShieldCheck size={23} />
                <div>
                  <strong>Your learning room is private</strong>
                  <p>Only the participants can access its conversation.</p>
                </div>
              </div>
              <div className="safety-item">
                <Hand size={23} />
                <div>
                  <strong>You’re in control</strong>
                  <p>End a session, block a participant, or submit a report.</p>
                </div>
              </div>
              <div className="safety-item">
                <Check size={23} />
                <div>
                  <strong>Feedback helps us learn, too</strong>
                  <p>
                    Reflect on your session with a rating and optional feedback.
                  </p>
                </div>
              </div>
            </div>
          </section>
          <section className="landing-cta">
            <div>
              <h2>
                What would you like
                <br />
                to understand today?
              </h2>
              <p>Bring a question. Leave with a little more clarity.</p>
            </div>
            <Link href="/register" className="btn light">
              Find your learning partner
            </Link>
          </section>
        </div>
      </main>
      <footer className="site-footer">
        <div className="container">
          <span>TalkWise · Built for learning, together.</span>
          <nav aria-label="Footer">
            <Link href="/community">Community guide</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/login">Log in</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
