import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faPaperPlane } from '@fortawesome/free-solid-svg-icons';
import { FormattedMessage } from 'react-intl';

const BULLETS = ['offerBullet1', 'offerBullet2', 'offerBullet3'];

export default function HireMe() {
    return (
        <section id="offer" className="relative py-16 w-full overflow-hidden">
            {/* Gradient background */}
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-500/20 via-transparent to-transparent" />

            <div className="relative max-w-2xl mx-auto px-4 text-center">
                <div className="
                    inline-flex items-center gap-2
                    text-xs font-semibold uppercase tracking-widest text-blue-200
                    px-3 py-1 rounded-full bg-white/10 ring-1 ring-white/20 mb-4
                ">
                    <FormattedMessage id="offerTag" defaultMessage="How I can help" />
                </div>

                <h2 className="mb-4 text-2xl md:text-3xl text-white font-bold">
                    <FormattedMessage id="hireMeMain" defaultMessage="Industrial & B2B digitalization, end to end." />
                </h2>

                <p className="text-blue-100/80 max-w-xl mx-auto text-base leading-relaxed">
                    <FormattedMessage id="hireMeText" defaultMessage="Let's work together to bring your projects to life." />
                </p>

                <ul className="mt-6 space-y-2 max-w-xl mx-auto text-left">
                    {BULLETS.map((b) => (
                        <li key={b} className="flex items-start gap-3 text-blue-50/90 text-sm">
                            <FontAwesomeIcon icon={faCheck} className="text-blue-300 mt-1 shrink-0" />
                            <span><FormattedMessage id={b} /></span>
                        </li>
                    ))}
                </ul>

                <div className="mt-8">
                    <a
                        href="#contact"
                        className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-white text-slate-900 font-semibold transition-all duration-300 hover:shadow-lg hover:shadow-white/25 hover:scale-105 active:scale-95"
                    >
                        <FormattedMessage id="hireMe" defaultMessage="Book a call" />
                        <FontAwesomeIcon icon={faPaperPlane} />
                    </a>
                </div>
            </div>
        </section>
    )
}
