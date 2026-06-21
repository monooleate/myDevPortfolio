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

                {/* Credibility points — icon beside the text so the cards stay
                    balanced at every width (the constrained xl panel makes 3
                    columns too narrow and leaves empty space). */}
                <div className="space-y-4 max-w-3xl mx-auto">
                    {POINTS.map((p) => (
                        <div key={p.titleKey} className="glass-card rounded-2xl p-5 sm:p-6 card-hover flex items-start gap-4">
                            <div className="
                                w-12 h-12 shrink-0 rounded-xl
                                bg-gradient-to-br from-blue-500 to-indigo-500
                                flex items-center justify-center shadow-lg
                            ">
                                <FontAwesomeIcon icon={p.icon} className="text-white text-lg" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-base">
                                    <FormattedMessage id={p.titleKey} />
                                </h3>
                                <p className="text-uni-muted text-sm mt-1 leading-relaxed">
                                    <FormattedMessage id={p.descKey} />
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
