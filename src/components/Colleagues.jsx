import { useContext } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUserGroup, faArrowUpRightFromSquare, faGlobe } from '@fortawesome/free-solid-svg-icons';
import { FormattedMessage } from 'react-intl';
import { Context } from './LanguageWrapper';
import colleaguesData from '../assets/colleagues.json';

// Strip protocol/www for a clean display label (e.g. "rekaerdei.com").
function prettyDomain(url) {
    try {
        return new URL(url).hostname.replace(/^www\./, '');
    } catch {
        return url;
    }
}

// Whole card is a single external <a> to the person's site. We use rel="noopener"
// (NOT noreferrer) on purpose: it keeps the link a real, followed endorsement and
// lets their analytics attribute the referral back to this site.
function ColleagueCard({ person, isHu }) {
    const name = isHu ? person.nameHu : person.nameEn;
    const role = isHu ? person.roleHu : person.roleEn;
    const desc = isHu ? person.descHu : person.descEn;
    const tag = isHu ? person.tagHu : person.tagEn;
    const url = (isHu ? person.urlHu : person.urlEn) || person.url;

    return (
        <a
            href={url}
            target="_blank"
            rel="noopener"
            aria-label={`${name} — ${prettyDomain(url)}`}
            className="group relative block glass-card card-hover rounded-2xl overflow-hidden"
        >
            {/* Decorative gradient halo on hover */}
            <div
                aria-hidden="true"
                className={`absolute -inset-px rounded-2xl bg-gradient-to-br ${person.color} opacity-0 group-hover:opacity-30 blur-md transition-opacity duration-500 pointer-events-none`}
            />
            {/* Slim gradient accent strip on the left edge */}
            <div
                aria-hidden="true"
                className={`absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b ${person.spine} transition-all duration-500 group-hover:w-1.5`}
            />

            <div className="relative p-6 md:p-8">
                <div className="flex items-start gap-4">
                    <img
                        src={person.photo}
                        alt={name}
                        loading="lazy"
                        width="80"
                        height="80"
                        className="w-16 h-16 md:w-20 md:h-20 rounded-full object-cover ring-2 ring-uni-border shadow-md shrink-0"
                    />
                    <div className="min-w-0">
                        <h3 className="text-lg md:text-xl font-bold leading-snug text-uni-text group-hover:text-uni-palette transition-colors duration-300">
                            {name}
                        </h3>
                        <p className="text-sm text-uni-muted mt-0.5">{role}</p>
                        {tag && (
                            <span className="inline-flex items-center mt-2 text-[10px] font-semibold tracking-widest uppercase px-2.5 py-1 rounded-full bg-uni-palette/10 text-uni-palette ring-1 ring-uni-palette/20">
                                {tag}
                            </span>
                        )}
                    </div>
                </div>

                <p className="text-sm text-uni-muted leading-relaxed mt-4">{desc}</p>

                {/* Footer: domain + visit affordance */}
                <div className="flex items-center justify-between mt-5 pt-4 border-t border-uni-border">
                    <span className="inline-flex items-center gap-2 text-xs text-uni-muted">
                        <FontAwesomeIcon icon={faGlobe} className="text-uni-palette" />
                        {prettyDomain(url)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-uni-palette">
                        <FormattedMessage id="colleaguesVisit" defaultMessage="Visit site" />
                        <FontAwesomeIcon
                            icon={faArrowUpRightFromSquare}
                            className="text-xs transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        />
                    </span>
                </div>
            </div>
        </a>
    );
}

export default function Colleagues() {
    const context = useContext(Context);
    const isHu = context.locale.includes('hu');

    return (
        <section id="colleagues" className="section-padding bg-uni-odd text-uni-text">
            <div className="max-w-5xl mx-auto">
                {/* Header */}
                <div className="text-center pb-10">
                    <div className="
                        inline-flex items-center gap-2
                        text-xs font-semibold uppercase tracking-widest
                        text-uni-palette
                        px-3 py-1 rounded-full
                        bg-uni-palette/10 ring-1 ring-uni-palette/20
                        mb-4
                    ">
                        <FontAwesomeIcon icon={faUserGroup} className="text-[10px]" />
                        <FormattedMessage id="colleaguesTag" defaultMessage="Trusted professionals" />
                    </div>
                    <h2 className="text-3xl sm:text-4xl tracking-tight font-bold">
                        <FormattedMessage id="colleaguesTitle" defaultMessage="People I love working with" />
                    </h2>
                    <p className="text-uni-muted max-w-xl mx-auto mt-3 text-base">
                        <FormattedMessage
                            id="colleaguesIntro"
                            defaultMessage="Professionals whose work I know first-hand and recommend without reservation."
                        />
                    </p>
                </div>

                {/* Cards — single column, capped width so one card doesn't stretch */}
                <div className="grid grid-cols-1 gap-6 max-w-2xl mx-auto">
                    {colleaguesData.map((person) => (
                        <ColleagueCard key={person.id} person={person} isHu={isHu} />
                    ))}
                </div>
            </div>
        </section>
    );
}
