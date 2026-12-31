import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  CheckCircle2,
  Github,
  Linkedin,
  Send,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { isSafeHref, sendContactEmailNotification } from '../lib/api';
import { submitContactMessage } from '../lib/portfolioService';
import { MagneticButton } from './MagneticButton';

export function ContactSection() {
  const { portfolio, notify } = usePortfolio();
  const { profile } = portfolio;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (name.trim().length < 2) {
      setFeedback({ kind: 'error', text: 'Please enter your full name.' });
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setFeedback({ kind: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (subject.trim().length < 2) {
      setFeedback({ kind: 'error', text: 'Please add a subject line.' });
      return;
    }
    if (message.trim().length < 10) {
      setFeedback({ kind: 'error', text: 'Please enter at least 10 characters.' });
      return;
    }

    setSubmitting(true);
    try {
      const notifyRes = await sendContactEmailNotification({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
        companyWebsite,
      });

      await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
        emailDelivered: Boolean(notifyRes.delivered),
      });

      setFeedback({
        kind: 'success',
        text: notifyRes.delivered
          ? 'Message delivered via email and saved to the portfolio inbox.'
          : `Message saved securely to the portfolio inbox. You can also write directly to ${profile.email}.`,
      });
      notify('Message sent successfully.', 'success');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setCompanyWebsite('');
    } catch {
      setFeedback({
        kind: 'error',
        text: `Unable to send right now. Please email ${profile.email} directly.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const lineInput =
    'w-full py-3 bg-transparent border-b border-slate-900/18 dark:border-white/18 text-sm sm:text-[15px] text-[#090B10] dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#5B6478] focus:outline-none focus:border-[#2563EB] dark:focus:border-[#3B82F6] transition-colors rounded-none';

  return (
    <section
      id="contact"
      className="relative py-28 sm:py-36 border-t border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#050608] overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8">
        <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/10 pb-4 mb-16 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A]">
          <span>
            <span className="text-[#2563EB] dark:text-[#3B82F6] mr-2">07</span>
            Initiate Contact
          </span>
          <span>Hyderabad · IST</span>
        </div>

        {/* Monumental headline */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="mb-16 sm:mb-20"
        >
          <h2 className="font-display font-extrabold tracking-[-0.044em] leading-[0.96] text-[clamp(2.8rem,7.2vw,6.8rem)] text-[#090B10] dark:text-[#F5F7FA] max-w-5xl">
            Let&rsquo;s build what&rsquo;s{' '}
            <span className="text-[#2563EB] dark:text-[#3B82F6]">next.</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-16 items-start">
          {/* Direct channels */}
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-6">
              <div className="pb-5 border-b border-slate-900/10 dark:border-white/10">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A] mb-2">
                  Email
                </p>
                <a
                  href={`mailto:${profile.email}`}
                  data-cursor="MAIL"
                  className="group inline-flex items-center gap-2 font-display text-xl sm:text-2xl font-semibold text-[#090B10] dark:text-white hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors break-all"
                >
                  <span>{profile.email}</span>
                  <ArrowUpRight className="w-5 h-5 shrink-0 opacity-50 group-hover:opacity-100" />
                </a>
              </div>

              <div className="pb-5 border-b border-slate-900/10 dark:border-white/10">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A] mb-2">
                  Phone
                </p>
                <a
                  href={`tel:${profile.phone.replace(/\s+/g, '')}`}
                  className="font-mono text-lg text-[#090B10] dark:text-white hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors tabular-nums"
                >
                  {profile.phone}
                </a>
              </div>

              <div className="pb-5 border-b border-slate-900/10 dark:border-white/10">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A] mb-2">
                  Base
                </p>
                <p className="text-base text-[#090B10] dark:text-white">{profile.location}</p>
                <p className="font-mono text-xs text-slate-500 dark:text-[#6D768A] mt-1 tabular-nums">
                  17.3850° N · 78.4867° E
                </p>
              </div>
            </div>

            {(isSafeHref(profile.githubUrl) || isSafeHref(profile.linkedinUrl)) && (
              <div className="flex flex-wrap gap-6 font-mono text-xs uppercase tracking-[0.14em]">
                {isSafeHref(profile.githubUrl) && (
                  <a
                    href={profile.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-slate-700 dark:text-[#C8D0DF] hover:text-[#2563EB] dark:hover:text-white"
                  >
                    <Github className="w-4 h-4" />
                    <span>GitHub</span>
                  </a>
                )}
                {isSafeHref(profile.linkedinUrl) && (
                  <a
                    href={profile.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-slate-700 dark:text-[#C8D0DF] hover:text-[#2563EB] dark:hover:text-white"
                  >
                    <Linkedin className="w-4 h-4" />
                    <span>LinkedIn</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Editorial hairline form */}
          <form onSubmit={handleSubmit} noValidate className="lg:col-span-7 space-y-7">
            <div className="hidden" aria-hidden="true">
              <label htmlFor="cw-field">Website</label>
              <input
                id="cw-field"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={companyWebsite}
                onChange={(e) => setCompanyWebsite(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-7">
              <div>
                <label
                  htmlFor="c-name"
                  className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A]"
                >
                  01 · Name
                </label>
                <input
                  id="c-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className={lineInput}
                />
              </div>
              <div>
                <label
                  htmlFor="c-email"
                  className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A]"
                >
                  02 · Email
                </label>
                <input
                  id="c-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@organization.com"
                  className={lineInput}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="c-subject"
                className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A]"
              >
                03 · Subject
              </label>
              <input
                id="c-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Role, project, or collaboration"
                className={lineInput}
              />
            </div>

            <div>
              <label
                htmlFor="c-message"
                className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A]"
              >
                04 · Message
              </label>
              <textarea
                id="c-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share a brief note about what you're building..."
                className={`${lineInput} resize-y`}
              />
            </div>

            {feedback && (
              <div
                role="status"
                className={`flex items-start gap-2.5 text-xs sm:text-[13px] py-3 px-4 rounded-xl border ${
                  feedback.kind === 'success'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
                }`}
              >
                {feedback.kind === 'success' && (
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <MagneticButton>
              <button
                type="submit"
                disabled={submitting}
                data-cursor="SEND"
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-[#090B10] dark:bg-white text-white dark:text-[#030305] text-xs font-mono font-medium uppercase tracking-[0.16em] hover:bg-[#2563EB] dark:hover:bg-[#3B82F6] dark:hover:text-white transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Sending...' : 'Send Message'}</span>
              </button>
            </MagneticButton>
          </form>
        </div>
      </div>
    </section>
  );
}
