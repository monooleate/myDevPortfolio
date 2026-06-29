import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faIndustry, faGraduationCap, faShieldHalved } from '@fortawesome/free-solid-svg-icons';
import { FormattedMessage } from 'react-intl';

// Foregrounds the MSc + chemical-industry years as a barrier-to-entry,
// not a buried CV line. Placed high (right after About) on purpose.
const POINTS = [
    { icon: faGraduationCap, titleKey: 'credPoint1Title', descKey: 'credPoint1Desc' },
    { icon: faIndustry, titleKey: 'credPoint2Title', descKey: 'credPoint2Desc' },
    { icon: faShieldHalved, titleKey: 'credPoint3Title', descKey: 'credPoint3Desc' },
];

export default function DomainCredibility() {
    return (
        <section id="credibility" className="section-padding bg-uni-odd text-uni-text">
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
                        <FontAwesomeIcon icon={faIndustry} className="text-[10px]" />
                        <FormattedMessage id="credTag" defaultMessage="Domain credibility" />
                    </div>
                    <h2 className="text-3xl sm:text-4xl tracking-tight font-bold">
                        <FormattedMessage id="credTitle" defaultMessage="I've worked the floor I now build for." />
                    </h2>
                    <p className="text-uni-muted max-w-2xl mx-auto mt-4 text-base leading-relaxed">
                        <FormattedMessage id="credIntro" />
                    </p>
                </div>

                {/* Credibility points — equal-height grid so the three cards stay
                    symmetric despite different description lengths: one centered
                    column on mobile, three aligned columns from sm up. Icon on
                    top gives the text the full card width (no ragged narrow
                    column), and grid stretch equalizes the card heights. */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-4xl mx-auto items-stretch">
                    {POINTS.map((p) => (
                        <div key={p.titleKey} className="glass-card card-hover rounded-2xl p-6 h-full flex flex-col items-center text-center">
                            <div className="
                                w-14 h-14 shrink-0 rounded-xl
                                bg-gradient-to-br from-blue-500 to-indigo-500
                                flex items-center justify-center shadow-lg mb-4
                            ">
                                <FontAwesomeIcon icon={p.icon} className="text-white text-lg" />
                            </div>
                            <h3 className="font-semibold text-base">
                                <FormattedMessage id={p.titleKey} />
                            </h3>
                            <p className="text-uni-muted text-sm mt-2 leading-relaxed">
                                <FormattedMessage id={p.descKey} />
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
