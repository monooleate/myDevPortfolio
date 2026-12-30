import { useMemo, useState } from 'react';
import { projectPath } from '../config/paths';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faArrowRight,
    faArrowUpRightFromSquare,
    faCloudSun,
    faCode,
    faPalette,
    faCalculator,
    faClock,
    faFlask,
    faGlobe,
    faFileExport,
    faRepeat,
    faHouse,
    faSnowflake,
    faScissors,
    faCalendarCheck,
    faTableCellsLarge,
    faLayerGroup,
    faClipboardList,
    faWineBottle,
    faHurricane,
    faCarSide,
    faSeedling,
    faIndustry,
    faRulerCombined,
    faTemperatureHigh,
    faMusic,
    faPaw,
    faBug,
    faHourglassHalf, faRoad, faStar,
    faFire,
    faHeartPulse,
    faBook,
} from '@fortawesome/free-solid-svg-icons';
import { faGithub, faLinkedin, faYoutube } from '@fortawesome/free-brands-svg-icons';
import { FormattedMessage, useIntl } from 'react-intl';
import { useParams } from 'react-router-dom';

const CATEGORIES = [
    { id: 'all',     labelKey: 'projCatAll',     icon: faLayerGroup },
    { id: 'saas',    labelKey: 'projCatSaas',    icon: faTableCellsLarge },
    { id: 'webapp',  labelKey: 'projCatWebApp',  icon: faCode },
    { id: 'website', labelKey: 'projCatWebsite', icon: faGlobe },
    { id: 'lab',     labelKey: 'projCatLab',     icon: faFlask },
];

const projects = [
    /* ---------- SaaS / flagship case studies ---------- */
    {
        id: 'operex',
        category: 'saas',
        titleKey: 'projOperexTitle',
        href: 'https://operex.eu',
        domain: 'operex.eu',
        // Live modules, each linked to its own landing page (HU has its own slugs).
        // Maintenance (CMMS) and incident investigation are not live yet, so they are not linked.
        links: [
            { label: 'operex.eu', href: 'https://operex.eu/', hrefHu: 'https://operex.eu/hu/', primary: true },
            { labelKey: 'operexModShiftLog', href: 'https://operex.eu/shift-log/', hrefHu: 'https://operex.eu/hu/muszaknaplo/' },
            { labelKey: 'operexModPtw', href: 'https://operex.eu/permit-to-work/', hrefHu: 'https://operex.eu/hu/munkavegzesi-engedely/' },
            { labelKey: 'operexModAnalytics', href: 'https://operex.eu/operations-analytics/', hrefHu: 'https://operex.eu/hu/uzemeltetesi-analitika/' },
            { labelKey: 'operexModEhs', href: 'https://operex.eu/ehs/', hrefHu: 'https://operex.eu/hu/ebk/' },
            { labelKey: 'operexModTraining', href: 'https://operex.eu/training/', hrefHu: 'https://operex.eu/hu/kepzes/' },
            // Developer API page exists in English only.
            { labelKey: 'operexModApi', href: 'https://operex.eu/engine/shift-scheduling/' },
        ],
        social: [
            { site: 'LinkedIn', href: 'https://www.linkedin.com/company/operex-eu' },
            { site: 'YouTube', href: 'https://www.youtube.com/@operexeu' },
        ],
        techStack: ['EU cloud', 'Audit trail', 'ISO 45001', 'NIS2'],
        icon: faClipboardList,
        color: 'from-amber-500 to-orange-600',
        featured: true,
        caseStudy: true,
        problemKey: 'projOperexProblem',
        forWhomKey: 'projOperexForWhom',
        outcomeKey: 'projOperexOutcome',
        defensibleKey: 'projOperexDefensible',
    },
    {
        id: 'cutoptim',
        category: 'saas',
        titleKey: 'projCutoptimTitle',
        href: 'https://cutoptim.com',
        domain: 'cutoptim.com',
        links: [
            { label: 'cutoptim.com', href: 'https://cutoptim.com', hrefHu: 'https://cutoptim.com/hu', primary: true },
            { labelKey: 'cutoptimEngine', href: 'https://cutoptim.com/engine', hrefHu: 'https://cutoptim.com/hu/engine' },
            // SDK and MCP guides exist in English only.
            { labelKey: 'cutoptimSdk', href: 'https://github.com/cutoptim' },
            { labelKey: 'cutoptimMcp', href: 'https://cutoptim.com/engine/reference/guides/mcp' },
            { labelKey: 'cutoptimConfigurator', href: 'https://cutoptim.com/configurator', hrefHu: 'https://cutoptim.com/hu/konfigurator' },
        ],
        social: [
            { site: 'LinkedIn', href: 'https://www.linkedin.com/company/cutoptim' },
            { site: 'YouTube', href: 'https://www.youtube.com/@CutOptim' },
            { site: 'GitHub', href: 'https://github.com/cutoptim' },
        ],
        techStack: ['True-shape nesting', 'Engine API', 'TS · Python · PHP SDK', 'MCP'],
        icon: faScissors,
        color: 'from-violet-500 to-fuchsia-500',
        featured: true,
        caseStudy: true,
        problemKey: 'projCutoptimProblem',
        forWhomKey: 'projCutoptimForWhom',
        // TODO(jmeszaros): add real waste-reduction % into projCutoptimOutcome if measured
        outcomeKey: 'projCutoptimOutcome',
        defensibleKey: 'projCutoptimDefensible',
    },
    {
        id: 'joboptim',
        category: 'saas',
        titleKey: 'projJoboptimTitle',
        href: 'https://joboptim.com',
        domain: 'joboptim.com',
        techStack: ['Work log', 'Photo + voice', 'Client tracking'],
        icon: faBook,
        color: 'from-sky-500 to-indigo-600',
        featured: true,
        caseStudy: true,
        problemKey: 'projJoboptimProblem',
        forWhomKey: 'projJoboptimForWhom',
        outcomeKey: 'projJoboptimOutcome',
        defensibleKey: 'projJoboptimDefensible',
    },
    {
        id: 'grabit',
        category: 'saas',
        titleKey: 'projGrabitTitle',
        href: 'https://grabtheslot.com',
        domain: 'grabtheslot.com',
        links: [
            { label: 'grabtheslot.com', href: 'https://grabtheslot.com', primary: true },
            { label: 'grabtheslot.de', href: 'https://grabtheslot.de' },
            { label: 'grabit.hu', href: 'https://grabit.hu' },
        ],
        techStack: ['Booking', 'Calendar', 'SaaS'],
        icon: faCalendarCheck,
        color: 'from-cyan-500 to-blue-500',
        featured: true,
        caseStudy: true,
        problemKey: 'projGrabitProblem',
        forWhomKey: 'projGrabitForWhom',
        // TODO(jmeszaros): add real metric (active businesses / bookings) into projGrabitOutcome if available
        outcomeKey: 'projGrabitOutcome',
        defensibleKey: 'projGrabitDefensible',
    },

    /* ---------- Web Apps ---------- */
    {
        id: 'seotudas',
        category: 'webapp',
        titleKey: 'business1Title',
        href: 'https://seotudas.hu',
        domain: 'seotudas.hu',
        techStack: ['SEO', 'Content', '16 Tools'],
        icon: faGlobe,
        color: 'from-emerald-500 to-green-600',
        featured: true,
        caseStudy: true,
        problemKey: 'projSeotudasProblem',
        forWhomKey: 'projSeotudasForWhom',
        outcomeKey: 'projSeotudasOutcome',
        defensibleKey: 'projSeotudasDefensible',
    },
    {
        id: 'matekmegoldasok',
        category: 'webapp',
        titleKey: 'business6Title',
        descKey: 'business6Desc',
        href: 'https://matekmegoldasok.hu',
        domain: 'matekmegoldasok.hu',
        techStack: ['Education', 'Math'],
        icon: faCalculator,
        color: 'from-cyan-500 to-blue-600',
        featured: true,
    },
    {
        id: 'trackwell',
        category: 'webapp',
        titleKey: 'projTrackwellTitle',
        descKey: 'projTrackwellDesc',
        href: 'https://trackwell.eu',
        domain: 'trackwell.eu',
        techStack: ['Astro', 'Svelte', 'PDF pipeline'],
        icon: faHeartPulse,
        color: 'from-violet-500 to-purple-600',
        featured: true,
    },
    {
        id: 'konvertalo',
        category: 'webapp',
        titleKey: 'business7Title',
        descKey: 'business7Desc',
        href: 'https://konvertalo.hu',
        techStack: ['Converter', 'Browser-only'],
        icon: faFileExport,
        color: 'from-teal-500 to-emerald-600',
    },
    {
        id: 'instrumenteonline',
        category: 'webapp',
        titleKey: 'business8Title',
        descKey: 'business8Desc',
        href: 'https://instrumenteonline.ro',
        techStack: ['Converter', 'RO'],
        icon: faRepeat,
        color: 'from-orange-500 to-red-600',
    },

    /* ---------- Websites ---------- */
    {
        id: 'wondersheets',
        category: 'website',
        titleKey: 'projWondersheetsTitle',
        descKey: 'projWondersheetsDesc',
        href: 'https://wondersheets.eu',
        domain: 'wondersheets.eu',
        techStack: ['Astro', 'Webshop', '8 languages'],
        icon: faTableCellsLarge,
        color: 'from-emerald-500 to-teal-500',
        featured: true,
    },
    {
        id: 'hazepitesikalauz',
        category: 'website',
        titleKey: 'business9Title',
        descKey: 'business9Desc',
        href: 'https://hazepitesikalauz.hu',
        techStack: ['Guide', 'Calculators'],
        icon: faHouse,
        color: 'from-yellow-500 to-amber-600',
    },
    {
        id: 'klimamfc',
        category: 'website',
        titleKey: 'projKlimamfcTitle',
        descKey: 'projKlimamfcDesc',
        href: 'https://klimamfc.hu',
        techStack: ['HVAC', 'Service'],
        icon: faSnowflake,
        color: 'from-sky-500 to-cyan-600',
    },
    
    /* ---------- Lab / Hobby ---------- */
    {
        id: 'lab-mydev',
        category: 'lab',
        titleKey: 'portfolio1',
        descKey: 'portfolio1Intro',
        actionKey: 'portfolio1Action',
        href: 'https://github.com/monooleate/myDevPortfolio',
        techStack: ['React', 'Tailwind', 'Vite'],
        icon: faCode,
        color: 'from-blue-500 to-cyan-500',
        isGithub: true,
    },
    {
        id: 'lab-saas-playbook',
        category: 'lab',
        titleKey: 'projPlaybookTitle',
        descKey: 'projPlaybookDesc',
        actionKey: 'projPlaybookAction',
        href: 'https://github.com/monooleate/saas-playbook',
        techStack: ['SaaS', 'Field guide', 'Open source'],
        icon: faBook,
        color: 'from-slate-500 to-gray-700',
        isGithub: true,
    },
    {
        id: 'lab-pathfinder',
        category: 'lab',
        titleKey: 'portfolio2',
        descKey: 'portfolio2Intro',
        actionKey: 'portfolio2Action',
        page: 'pathfinder',
        techStack: ['React', 'BFS', 'DFS'],
        icon: faCode,
        color: 'from-purple-500 to-pink-500',
    },
    {
        id: 'lab-weather',
        category: 'lab',
        titleKey: 'portfolio3',
        descKey: 'portfolio3Intro',
        actionKey: 'portfolio3Action',
        page: 'weather',
        techStack: ['React', 'OpenWeatherMap'],
        icon: faCloudSun,
        color: 'from-sky-500 to-blue-500',
    },
    {
        id: 'lab-markdown',
        category: 'lab',
        titleKey: 'portfolio4',
        descKey: 'portfolio4Intro',
        actionKey: 'portfolio4Action',
        page: 'markdown',
        techStack: ['React', 'Markdown'],
        icon: faCode,
        color: 'from-emerald-500 to-teal-500',
    },
    {
        id: 'lab-colors',
        category: 'lab',
        titleKey: 'portfolio5',
        descKey: 'portfolio5Intro',
        actionKey: 'portfolio5Action',
        page: 'colors',
        techStack: ['React', 'HSL'],
        icon: faPalette,
        color: 'from-orange-500 to-red-500',
    },
    {
        id: 'lab-calculator',
        category: 'lab',
        titleKey: 'portfolio6',
        descKey: 'portfolio6Intro',
        actionKey: 'portfolio6Action',
        page: 'calculator',
        techStack: ['React', 'JavaScript'],
        icon: faCalculator,
        color: 'from-indigo-500 to-purple-500',
    },
    {
        id: 'lab-pomodoro',
        category: 'lab',
        titleKey: 'portfolio7',
        descKey: 'portfolio7Intro',
        actionKey: 'portfolio7Action',
        page: 'pomodoro',
        techStack: ['React', 'SVG'],
        icon: faClock,
        color: 'from-rose-500 to-pink-500',
    },
    {
        id: 'lab-molecular',
        category: 'lab',
        titleKey: 'portfolio8',
        descKey: 'portfolio8Intro',
        actionKey: 'portfolio8Action',
        page: 'molecular',
        techStack: ['React', 'Chemistry'],
        icon: faFlask,
        color: 'from-teal-500 to-emerald-500',
    },
    {
        id: 'lab-group-testing',
        category: 'lab',
        titleKey: 'portfolio9',
        descKey: 'portfolio9Intro',
        actionKey: 'portfolio9Action',
        page: 'group-testing',
        techStack: ['React', 'Math', 'SVG'],
        icon: faWineBottle,
        color: 'from-red-500 to-rose-600',
    },
    {
        id: 'lab-black-hole',
        category: 'lab',
        titleKey: 'portfolio10',
        descKey: 'portfolio10Intro',
        actionKey: 'portfolio10Action',
        page: 'black-hole',
        techStack: ['React', 'three.js', 'GLSL'],
        icon: faHurricane,
        color: 'from-blue-500 to-indigo-700',
    },
    {
        id: 'lab-traffic-jam',
        category: 'lab',
        titleKey: 'portfolio12',
        descKey: 'portfolio12Intro',
        actionKey: 'portfolio12Action',
        page: 'traffic-jam',
        techStack: ['React', 'WebGL 2', 'Math'],
        icon: faCarSide,
        color: 'from-amber-400 to-rose-500',
    },
    {
        id: 'lab-game-of-life',
        category: 'lab',
        titleKey: 'portfolio13',
        descKey: 'portfolio13Intro',
        actionKey: 'portfolio13Action',
        page: 'game-of-life',
        techStack: ['React', 'Canvas', 'Math'],
        icon: faSeedling,
        color: 'from-lime-500 to-teal-600',
    },
    {
        id: 'lab-factory-line',
        category: 'lab',
        titleKey: 'portfolio14',
        descKey: 'portfolio14Intro',
        actionKey: 'portfolio14Action',
        page: 'factory-line',
        techStack: ['React', 'Canvas', 'Queueing'],
        icon: faIndustry,
        color: 'from-orange-500 to-amber-700',
    },
    {
        id: 'lab-cutting-stock',
        category: 'lab',
        titleKey: 'portfolio15',
        descKey: 'portfolio15Intro',
        actionKey: 'portfolio15Action',
        page: 'cutting-stock',
        techStack: ['React', 'SVG', 'Optimization'],
        icon: faRulerCombined,
        color: 'from-violet-500 to-amber-600',
    },
    {
        id: 'lab-meat-stall',
        category: 'lab',
        titleKey: 'portfolio16',
        descKey: 'portfolio16Intro',
        actionKey: 'portfolio16Action',
        page: 'meat-stall',
        techStack: ['React', 'Canvas', 'Physics'],
        icon: faTemperatureHigh,
        color: 'from-red-500 to-orange-500',
    },
    {
        id: 'lab-metronomes',
        category: 'lab',
        titleKey: 'portfolio17',
        descKey: 'portfolio17Intro',
        actionKey: 'portfolio17Action',
        page: 'metronomes',
        techStack: ['React', 'Canvas', 'Web Audio'],
        icon: faMusic,
        color: 'from-pink-500 to-indigo-500',
    },
    {
        id: 'lab-sky-through-time',
        category: 'lab',
        titleKey: 'portfolio22',
        descKey: 'portfolio22Intro',
        actionKey: 'portfolio22Action',
        page: 'sky-through-time',
        techStack: ['React', 'WebGL', 'Star catalogue'],
        icon: faStar,
        color: 'from-indigo-950 to-sky-500',
    },
    {
        id: 'lab-sixty-kilometres',
        category: 'lab',
        titleKey: 'portfolio21',
        descKey: 'portfolio21Intro',
        actionKey: 'portfolio21Action',
        page: 'sixty-kilometres',
        techStack: ['React', 'WebGL', 'OpenStreetMap'],
        icon: faRoad,
        color: 'from-indigo-900 to-orange-400',
    },
    {
        id: 'lab-humanity-hourglass',
        category: 'lab',
        titleKey: 'portfolio20',
        descKey: 'portfolio20Intro',
        actionKey: 'portfolio20Action',
        page: 'humanity-hourglass',
        techStack: ['React', 'WebGL', 'Data'],
        icon: faHourglassHalf,
        color: 'from-amber-500 to-purple-900',
    },
    {
        id: 'lab-turing-patterns',
        category: 'lab',
        titleKey: 'portfolio18',
        descKey: 'portfolio18Intro',
        actionKey: 'portfolio18Action',
        page: 'turing-patterns',
        techStack: ['React', 'WebGL', 'Math'],
        icon: faPaw,
        color: 'from-yellow-500 to-stone-700',
    },
    {
        id: 'lab-ant-colony',
        category: 'lab',
        titleKey: 'portfolio19',
        descKey: 'portfolio19Intro',
        actionKey: 'portfolio19Action',
        page: 'ant-colony',
        techStack: ['React', 'Canvas', 'Agents'],
        icon: faBug,
        color: 'from-lime-600 to-amber-600',
    },
    {
        id: 'lab-clay-pot-bbq',
        category: 'lab',
        titleKey: 'portfolio11',
        descKey: 'portfolio11Intro',
        actionKey: 'portfolio11Action',
        page: 'clay-pot-bbq',
        techStack: ['Node.js', 'PDFKit', 'MuPDF'],
        icon: faFire,
        color: 'from-orange-500 to-red-600',
    },
];

const SOCIAL_ICON = { LinkedIn: faLinkedin, YouTube: faYoutube, GitHub: faGithub };

const CATEGORY_BADGE_LABEL = {
    saas: 'SaaS',
    webapp: 'Web App',
    website: 'Website',
    lab: 'Lab',
};

function CaseStudyField({ labelId, valueId, highlight }) {
    return (
        <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-uni-palette">
                <FormattedMessage id={labelId} />
            </dt>
            <dd className={`text-sm mt-0.5 leading-relaxed ${highlight ? 'text-uni-text font-medium' : 'text-uni-muted'}`}>
                <FormattedMessage id={valueId} />
            </dd>
        </div>
    );
}

function ProjectCard({ project, lang, className = '' }) {
    const intl = useIntl();
    const [imgError, setImgError] = useState(false);
    const hasLinks = Array.isArray(project.links) && project.links.length > 0;
    const isInternal = !!project.page;
    const isDiscuss = !project.href && !project.page && !hasLinks; // e.g. OPEREX — no public URL yet
    const href = isInternal
        ? projectPath(lang, project.page)
        : isDiscuss
            ? `/${lang}/#contact`
            : project.href;
    const target = (isInternal || isDiscuss) ? undefined : '_blank';
    const rel = (isInternal || isDiscuss) ? undefined : 'noopener noreferrer';

    // Cards with multiple destinations render as a non-anchor container so the
    // per-domain links below are valid (no nested <a>); hover effects still
    // work via the `group` class on the container.
    const Wrapper = hasLinks ? 'div' : 'a';
    const wrapperProps = hasLinks ? {} : { href, target, rel };

    const showFavicon = project.featured && project.domain && !imgError;
    const faviconUrl = project.domain
        ? `https://www.google.com/s2/favicons?domain=${project.domain}&sz=128`
        : null;

    return (
        <Wrapper
            {...wrapperProps}
            className={`group relative block rounded-2xl ${className}`}
        >
            {/* Soft gradient halo on hover */}
            <div
                aria-hidden="true"
                className={`
                    absolute -inset-px rounded-2xl bg-gradient-to-br ${project.color}
                    opacity-0 group-hover:opacity-60 blur-md
                    transition-opacity duration-500
                    pointer-events-none
                `}
            />

            <article
                className="
                    relative h-full flex flex-col
                    glass-card rounded-2xl p-6
                    transition-all duration-300
                    group-hover:-translate-y-1 group-hover:shadow-xl group-hover:shadow-blue-500/10
                    dark:group-hover:shadow-indigo-500/10
                    overflow-hidden
                "
            >
                {/* Animated shimmer */}
                <div
                    aria-hidden="true"
                    className="
                        pointer-events-none absolute inset-0
                        bg-gradient-to-r from-transparent via-white/10 to-transparent dark:via-white/5
                        -translate-x-full group-hover:translate-x-full
                        transition-transform duration-1000
                    "
                />

                {/* Top row: icon/favicon + category badge */}
                <div className="relative flex items-start justify-between gap-3 mb-4">
                    {showFavicon ? (
                        <div className="
                            w-12 h-12 rounded-xl
                            bg-white dark:bg-slate-900
                            ring-1 ring-uni-border
                            shadow-md
                            flex items-center justify-center
                            overflow-hidden
                            transition-transform duration-300
                            group-hover:scale-110
                        ">
                            <img
                                src={faviconUrl}
                                alt=""
                                loading="lazy"
                                onError={() => setImgError(true)}
                                className="w-8 h-8 object-contain"
                            />
                        </div>
                    ) : (
                        <div className={`
                            w-12 h-12 rounded-xl bg-gradient-to-br ${project.color}
                            flex items-center justify-center shadow-lg
                            transition-transform duration-300 group-hover:scale-110
                        `}>
                            <FontAwesomeIcon icon={project.icon || faCode} className="text-white text-lg" />
                        </div>
                    )}

                    <span className="
                        inline-flex items-center
                        text-[11px] font-medium tracking-wide uppercase
                        px-2.5 py-1 rounded-full
                        bg-uni-palette/10 text-uni-palette
                        ring-1 ring-uni-palette/20
                    ">
                        {CATEGORY_BADGE_LABEL[project.category]}
                    </span>
                </div>

                {/* Title */}
                <h3 className="
                    relative text-lg font-semibold
                    text-uni-text group-hover:text-uni-palette
                    transition-colors duration-300
                ">
                    <FormattedMessage id={project.titleKey} />
                </h3>

                {project.caseStudy ? (
                    <>
                        {/* Outcome-based case study: problem / for whom / outcome / defensibility */}
                        <dl className="relative mt-3 space-y-3">
                            <CaseStudyField labelId="csProblem" valueId={project.problemKey} />
                            <CaseStudyField labelId="csForWhom" valueId={project.forWhomKey} />
                            <CaseStudyField labelId="csOutcome" valueId={project.outcomeKey} highlight />
                        </dl>

                        {/* Tech stack demoted to a small secondary line */}
                        {project.techStack && project.techStack.length > 0 && (
                            <p className="relative text-[11px] text-uni-muted/80 mt-4">
                                {project.techStack.join(' · ')}
                            </p>
                        )}
                    </>
                ) : (
                    <>
                        {/* Description */}
                        <p className="relative text-uni-muted text-sm mt-2 leading-relaxed">
                            <FormattedMessage id={project.descKey} />
                        </p>

                        {/* Tech stack */}
                        {project.techStack && project.techStack.length > 0 && (
                            <div className="relative flex flex-wrap gap-1.5 mt-4">
                                {project.techStack.map((tech) => (
                                    <span
                                        key={tech}
                                        className="
                                            text-[11px] font-medium
                                            px-2 py-0.5 rounded-md
                                            bg-uni-bg/60 text-uni-muted
                                            ring-1 ring-uni-border
                                        "
                                    >
                                        {tech}
                                    </span>
                                ))}
                            </div>
                        )}
                    </>
                )}

                {/* Spacer pushes CTA to bottom for uniform card height */}
                <div className="flex-grow" />

                {/* CTA */}
                <div className="
                    relative mt-4 pt-4 border-t border-uni-border/60
                    flex items-center gap-2 text-sm font-medium text-uni-palette
                ">
                    {hasLinks ? (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                            {project.links.map((l) => (
                                <a
                                    key={l.href}
                                    href={(lang === 'hu' && l.hrefHu) || l.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`inline-flex items-center gap-1 hover:underline ${l.primary ? 'font-semibold' : 'font-medium'}`}
                                >
                                    {l.labelKey ? <FormattedMessage id={l.labelKey} /> : l.label}
                                    <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="text-[10px]" />
                                </a>
                            ))}
                            {project.social?.length > 0 && (
                                <span className="flex items-center gap-1">
                                    {project.social.map((s) => (
                                        <a
                                            key={s.site}
                                            href={s.href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={intl.formatMessage({ id: 'projSocialLabel' }, { name: intl.formatMessage({ id: project.titleKey }), site: s.site })}
                                            title={s.site}
                                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-lg text-uni-muted transition-colors hover:bg-uni-palette/10 hover:text-uni-palette"
                                        >
                                            <FontAwesomeIcon icon={SOCIAL_ICON[s.site]} />
                                        </a>
                                    ))}
                                </span>
                            )}
                        </div>
                    ) : project.isGithub ? (
                        <>
                            <FontAwesomeIcon icon={faGithub} />
                            <FormattedMessage id={project.actionKey || 'projVisit'} defaultMessage="Visit" />
                            <FontAwesomeIcon
                                icon={faArrowUpRightFromSquare}
                                className="ml-auto text-xs transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            />
                        </>
                    ) : isDiscuss ? (
                        <>
                            <FormattedMessage id="projDiscuss" defaultMessage="Discuss this" />
                            <FontAwesomeIcon
                                icon={faArrowRight}
                                className="ml-auto transition-transform duration-300 group-hover:translate-x-1"
                            />
                        </>
                    ) : isInternal ? (
                        <>
                            <FormattedMessage id={project.actionKey || 'projOpen'} defaultMessage="Open" />
                            <FontAwesomeIcon
                                icon={faArrowRight}
                                className="ml-auto transition-transform duration-300 group-hover:translate-x-1"
                            />
                        </>
                    ) : (
                        <>
                            <FormattedMessage id="projVisit" defaultMessage="Visit" />
                            <FontAwesomeIcon
                                icon={faArrowUpRightFromSquare}
                                className="ml-auto text-xs transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            />
                        </>
                    )}
                </div>
            </article>
        </Wrapper>
    );
}

export default function Portfolio() {
    const { lang } = useParams();
    const currentLang = lang || 'en';
    const [activeCategory, setActiveCategory] = useState('all');

    const counts = useMemo(() => {
        const c = { all: projects.length };
        for (const p of projects) c[p.category] = (c[p.category] || 0) + 1;
        return c;
    }, []);

    const filtered = useMemo(() => {
        if (activeCategory === 'all') return projects;
        return projects.filter((p) => p.category === activeCategory);
    }, [activeCategory]);

    return (
        <section id="portfolio" className="section-padding bg-uni-odd">
            <div className="max-w-5xl mx-auto">
                {/* Header */}
                <div className="text-center pb-8">
                    <h2 className="text-3xl sm:text-4xl tracking-tight font-bold text-uni-text">
                        <FormattedMessage id="portfolio" defaultMessage="Portfolio" />
                    </h2>
                    <p className="text-uni-muted max-w-xl mx-auto mt-3 text-base">
                        <FormattedMessage
                            id="portfolioIntro"
                            defaultMessage="Personal and client projects — from SaaS products to websites and lab experiments."
                        />
                    </p>
                </div>

                {/* Filter pills */}
                <div
                    role="tablist"
                    aria-label="Project categories"
                    className="flex flex-wrap items-center justify-center gap-2 pb-8"
                >
                    {CATEGORIES.map((cat) => {
                        const active = activeCategory === cat.id;
                        const count = counts[cat.id] || 0;
                        if (count === 0) return null;
                        return (
                            <button
                                key={cat.id}
                                role="tab"
                                aria-selected={active}
                                onClick={() => setActiveCategory(cat.id)}
                                className={`
                                    inline-flex items-center gap-2
                                    px-4 py-2 rounded-full
                                    text-sm font-medium
                                    transition-all duration-300
                                    focus:outline-none focus:ring-2 focus:ring-uni-palette focus:ring-offset-2 focus:ring-offset-uni-odd
                                    ${active
                                        ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-lg shadow-blue-500/25 scale-[1.03]'
                                        : 'bg-uni-card text-uni-text border border-uni-border hover:border-uni-palette/50 hover:bg-uni-palette/5'}
                                `}
                            >
                                <FontAwesomeIcon
                                    icon={cat.icon}
                                    className={`text-xs ${active ? 'text-white/90' : 'text-uni-palette'}`}
                                />
                                <FormattedMessage id={cat.labelKey} />
                                <span
                                    className={`
                                        text-[11px] tabular-nums px-1.5 rounded-full
                                        ${active
                                            ? 'bg-white/20 text-white'
                                            : 'bg-uni-palette/10 text-uni-palette'}
                                    `}
                                >
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {filtered.map((p) => (
                        <ProjectCard
                            key={p.id}
                            project={p}
                            lang={currentLang}
                            className={p.caseStudy ? 'sm:col-span-2' : ''}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
}
