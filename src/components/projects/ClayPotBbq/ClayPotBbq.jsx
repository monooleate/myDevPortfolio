import { FormattedMessage, useIntl } from 'react-intl';
import { useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFilePdf, faDownload, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { bbqGuides } from '../../../config/seoContent';

// Description page for the clay pot BBQ build guides. The PDFs (English
// and Hungarian) are generated in a separate repo (cserep-bbq) and shipped as static files
// under public/downloads/; the section drawings are cropped from those PDFs.
// Updating a guide = replace the PDF + drawing and the figures quoted in the
// bbq* i18n messages (page count, file size, specs).

const GUIDES = [
  {
    id: 'v3',
    nameKey: 'bbqV3Name',
    descKey: 'bbqV3Desc',
    metaKey: 'bbqV3Meta',
    statusKey: 'bbqStatusDesign',
    statusTone: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200',
  },
  {
    id: 'v2',
    nameKey: 'bbqV2Name',
    descKey: 'bbqV2Desc',
    metaKey: 'bbqV2Meta',
    statusKey: 'bbqStatusBuilt',
    statusTone: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  },
];

const FIGURES = [
  { id: 'v3-section', width: 1285, height: 869, altKey: 'bbqFigV3Alt', captionKey: 'bbqFigV3' },
  { id: 'v2-section', width: 1285, height: 705, altKey: 'bbqFigV2Alt', captionKey: 'bbqFigV2' },
];

// [label, V2, V3]
const COMPARE = [
  ['bbqRowStatus', 'bbqV2Status', 'bbqV3Status'],
  ['bbqRowPots', 'bbqV2Pots', 'bbqV3Pots'],
  ['bbqRowAir', 'bbqV2Air', 'bbqV3Air'],
  ['bbqRowHeat', 'bbqV2Heat', 'bbqV3Heat'],
  ['bbqRowGap', 'bbqV2Gap', 'bbqV3Gap'],
  ['bbqRowLoss', 'bbqV2Loss', 'bbqV3Loss'],
  ['bbqRowCharcoal', 'bbqV2Charcoal', 'bbqV3Charcoal'],
  ['bbqRowGrate', 'bbqV2Grate', 'bbqV3Grate'],
  ['bbqRowSize', 'bbqV2Size', 'bbqV3Size'],
  ['bbqRowMass', 'bbqV2Mass', 'bbqV3Mass'],
  ['bbqRowPrice', 'bbqV2Price', 'bbqV3Price'],
];

// [weak point of V2, what V3 does about it]
const FIXES = [1, 2, 3, 4, 5, 6].map((n) => [`bbqWeak${n}`, `bbqFix${n}`]);

const HOW = ['bbqHow1', 'bbqHow2', 'bbqHow3', 'bbqHow4', 'bbqHow5'];
const INSIDE = ['bbqInside1', 'bbqInside2', 'bbqInside3', 'bbqInside4', 'bbqInside5'];
const GENERATOR = ['bbqGen1', 'bbqGen2', 'bbqGen3', 'bbqGen4', 'bbqGen5'];
const STACK = ['Node.js', 'PDFKit', 'MuPDF'];

const rich = {
  b: (chunks) => <strong className="font-semibold text-gray-900 dark:text-gray-100">{chunks}</strong>,
};

const CARD = 'bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl shadow-lg border border-gray-200 dark:border-slate-700 p-5 sm:p-6';
const H2 = 'text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100';
const PROSE = 'text-sm sm:text-base leading-relaxed text-gray-700 dark:text-gray-300';
const TH = 'px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400';
// column tag shown inside each cell while the comparison table is stacked
const MOBILE_TAG = 'block text-[10px] font-semibold uppercase tracking-wider text-gray-500 sm:hidden dark:text-gray-400';
const TD = 'px-3 py-2.5 align-top text-sm text-gray-700 dark:text-gray-300';

function GuideCard({ guide, lang }) {
  const other = lang === 'hu' ? 'en' : 'hu';
  return (
    <li className={`${CARD} flex flex-col gap-3`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
          <FontAwesomeIcon icon={faFilePdf} className="text-red-500" aria-hidden="true" />
          <FormattedMessage id={guide.nameKey} />
        </h3>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${guide.statusTone}`}>
          <FormattedMessage id={guide.statusKey} />
        </span>
      </div>
      <p className={`${PROSE} flex-1`}><FormattedMessage id={guide.descKey} /></p>
      <p className="text-xs text-gray-500 dark:text-gray-400"><FormattedMessage id={guide.metaKey} /></p>
      <a
        href={bbqGuides[guide.id][lang]}
        download
        type="application/pdf"
        hrefLang={lang}
        data-umami-event="bbq-guide-download"
        data-umami-event-version={guide.id}
        data-umami-event-lang={lang}
        className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:from-blue-600 hover:to-indigo-600 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-800"
      >
        <FontAwesomeIcon icon={faDownload} aria-hidden="true" />
        <FormattedMessage id="bbqDownload" />
        <span className="sr-only">: <FormattedMessage id={guide.nameKey} /></span>
      </a>
      <a
        href={bbqGuides[guide.id][other]}
        download
        type="application/pdf"
        hrefLang={other}
        lang={other}
        data-umami-event="bbq-guide-download"
        data-umami-event-version={guide.id}
        data-umami-event-lang={other}
        className="self-start text-sm text-gray-600 underline underline-offset-2 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
      >
        <FormattedMessage id="bbqDownloadOther" />
      </a>
    </li>
  );
}

export default function ClayPotBbq() {
  const intl = useIntl();
  const lang = useParams().lang === 'hu' ? 'hu' : 'en';
  const figures = FIGURES.map((fig) => ({ ...fig, src: `/clay-pot-bbq/${fig.id}-${lang}.png` }));
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50 to-amber-50 dark:from-slate-950 dark:via-slate-900 dark:to-stone-900 p-4 sm:p-6 lg:p-8">
      <article className="max-w-4xl mx-auto space-y-6">

        <header className="text-center space-y-2 pt-4 pb-2">
          <h1 className="text-3xl sm:text-4xl font-bold text-balance bg-gradient-to-r from-orange-600 to-red-600 dark:from-orange-400 dark:to-red-400 bg-clip-text text-transparent">
            <FormattedMessage id="bbqTitle" />
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm sm:text-base max-w-2xl mx-auto">
            <FormattedMessage id="bbqSubtitle" />
          </p>
        </header>

        {/* Downloads first: it is what most visitors come for */}
        <section aria-labelledby="bbq-downloads" className="space-y-3">
          <h2 id="bbq-downloads" className={H2}><FormattedMessage id="bbqDownloadsTitle" /></h2>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {GUIDES.map((guide) => <GuideCard key={guide.id} guide={guide} lang={lang} />)}
          </ul>
        </section>

        {/* What it is */}
        <section aria-labelledby="bbq-about" className={`${CARD} space-y-3`}>
          <h2 id="bbq-about" className={H2}><FormattedMessage id="bbqAboutTitle" /></h2>
          <p className={PROSE}><FormattedMessage id="bbqAboutText1" /></p>
          <p className={PROSE}><FormattedMessage id="bbqAboutText2" /></p>
        </section>

        {/* Section drawings, cropped from the guides */}
        <section aria-label={intl.formatMessage({ id: 'bbqFiguresLabel' })} className="grid grid-cols-1 gap-4">
          {figures.map((fig) => (
            <figure key={fig.src} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-lg dark:border-slate-700">
              {/* labels are small on phones: link to the full-size drawing */}
              <a href={fig.src} target="_blank" rel="noopener noreferrer" title={intl.formatMessage({ id: 'bbqFigOpen' })}>
                <img
                  src={fig.src}
                  width={fig.width}
                  height={fig.height}
                  loading="lazy"
                  decoding="async"
                  alt={intl.formatMessage({ id: fig.altKey })}
                  className="block h-auto w-full"
                />
              </a>
              <figcaption className="border-t border-gray-200 bg-white px-4 py-2.5 text-xs text-gray-600 sm:text-sm">
                <FormattedMessage id={fig.captionKey} />
              </figcaption>
            </figure>
          ))}
        </section>

        {/* V2 vs V3 */}
        <section aria-labelledby="bbq-compare" className={`${CARD} space-y-3`}>
          <h2 id="bbq-compare" className={H2}><FormattedMessage id="bbqCompareTitle" /></h2>
          {/* stacked rows on phones, a real table from `sm` up */}
          <div>
            <table className="block w-full border-collapse sm:table">
              <thead className="hidden sm:table-header-group">
                <tr className="border-b border-gray-200 dark:border-slate-700">
                  <th scope="col" className={TH}><FormattedMessage id="bbqColSpec" /></th>
                  <th scope="col" className={TH}><FormattedMessage id="bbqColV2" /></th>
                  <th scope="col" className={TH}><FormattedMessage id="bbqColV3" /></th>
                </tr>
              </thead>
              <tbody className="block sm:table-row-group">
                {COMPARE.map(([label, v2, v3]) => (
                  <tr key={label} className="grid grid-cols-2 border-b border-gray-100 py-1 last:border-0 sm:table-row sm:py-0 dark:border-slate-700/60">
                    <th scope="row" className={`${TD} col-span-2 pb-0 text-left font-semibold text-gray-900 sm:w-1/4 sm:pb-2.5 dark:text-gray-100`}>
                      <FormattedMessage id={label} />
                    </th>
                    <td className={TD}><span className={MOBILE_TAG}>V2</span><FormattedMessage id={v2} /></td>
                    <td className={TD}><span className={MOBILE_TAG}>V3</span><FormattedMessage id={v3} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* How it works */}
        <section aria-labelledby="bbq-how" className={`${CARD} space-y-3`}>
          <h2 id="bbq-how" className={H2}><FormattedMessage id="bbqHowTitle" /></h2>
          <ul className={`${PROSE} list-disc pl-5 space-y-2`}>
            {HOW.map((key) => <li key={key}><FormattedMessage id={key} values={rich} /></li>)}
          </ul>
        </section>

        {/* What V3 fixes */}
        <section aria-labelledby="bbq-fixes" className={`${CARD} space-y-3`}>
          <h2 id="bbq-fixes" className={H2}><FormattedMessage id="bbqFixTitle" /></h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-slate-700">
                  <th scope="col" className={TH}><FormattedMessage id="bbqColWeak" /></th>
                  <th scope="col" className={TH}><FormattedMessage id="bbqColFix" /></th>
                </tr>
              </thead>
              <tbody>
                {FIXES.map(([weak, fix]) => (
                  <tr key={weak} className="border-b border-gray-100 last:border-0 dark:border-slate-700/60">
                    <td className={`${TD} w-1/2`}><FormattedMessage id={weak} /></td>
                    <td className={TD}><FormattedMessage id={fix} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Contents of the guides */}
        <section aria-labelledby="bbq-inside" className={`${CARD} space-y-3`}>
          <h2 id="bbq-inside" className={H2}><FormattedMessage id="bbqInsideTitle" /></h2>
          <ul className={`${PROSE} list-disc pl-5 space-y-2`}>
            {INSIDE.map((key) => <li key={key}><FormattedMessage id={key} /></li>)}
          </ul>
        </section>

        {/* The generator */}
        <section aria-labelledby="bbq-gen" className={`${CARD} space-y-3`}>
          <h2 id="bbq-gen" className={H2}><FormattedMessage id="bbqGenTitle" /></h2>
          <p className={PROSE}><FormattedMessage id="bbqGenText" /></p>
          <ul className={`${PROSE} list-disc pl-5 space-y-2`}>
            {GENERATOR.map((key) => <li key={key}><FormattedMessage id={key} values={rich} /></li>)}
          </ul>
          <ul className="flex flex-wrap gap-2 pt-1" aria-label={intl.formatMessage({ id: 'bbqStackLabel' })}>
            {STACK.map((name) => (
              <li key={name} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-gray-700 dark:bg-slate-900/60 dark:text-gray-300">
                {name}
              </li>
            ))}
          </ul>
        </section>

        {/* Safety */}
        <section aria-labelledby="bbq-safety" className="rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:p-6 dark:border-amber-800 dark:bg-amber-900/20">
          <h2 id="bbq-safety" className="flex items-center gap-2 text-lg font-semibold text-amber-800 dark:text-amber-300">
            <FontAwesomeIcon icon={faTriangleExclamation} aria-hidden="true" />
            <FormattedMessage id="bbqSafetyTitle" />
          </h2>
          <p className={`${PROSE} mt-2`}><FormattedMessage id="bbqSafetyText" /></p>
        </section>
      </article>
    </div>
  );
}
