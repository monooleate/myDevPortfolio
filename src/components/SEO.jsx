import { useEffect } from 'react';
import { Helmet } from 'react-helmet'
import { useLocation, useParams } from 'react-router-dom';
import { SITE_URL, personLd, serviceLd, colleaguesLd } from '../config/seoContent';

export default function SEO({ title, description, type = 'website', keywords = [], lang }) {
    const location = useLocation();
    const { lang: paramLang } = useParams();
    const currentLang = lang || paramLang || 'en';
    const altLang = currentLang === 'en' ? 'hu' : 'en';
    const baseUrl = SITE_URL;
    const ld = currentLang === 'hu' ? 'hu' : 'en';

    // Normalize pathname: strip trailing slash (except for root) so canonical
    // always matches a single, deduplicated URL form. This prevents the GSC
    // "Duplicate without user-selected canonical" issue between /en and /en/.
    const rawPath = location.pathname || '/';
    const normalizedPath =
        rawPath !== '/' && rawPath.endsWith('/')
            ? rawPath.replace(/\/+$/, '')
            : rawPath;

    const currentUrl = `${baseUrl}${normalizedPath}`;
    const altUrl = currentUrl.replace(`/${currentLang}`, `/${altLang}`);

    const structuredData = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebSite",
                "url": baseUrl,
                "name": "János Mészáros — Industrial Software & Applied AI",
                "description": personLd.description[ld],
                "inLanguage": ["en", "hu"]
            },
            {
                "@type": "Person",
                "@id": `${baseUrl}/#person`,
                "name": personLd.name,
                "url": currentUrl,
                "jobTitle": personLd.jobTitle[ld],
                "description": personLd.description[ld],
                "knowsAbout": personLd.knowsAbout,
                "sameAs": personLd.sameAs,
                "knows": colleaguesLd.map((c) => ({ "@id": c.id }))
            },
            {
                "@type": "Service",
                "name": serviceLd.name[ld],
                "description": serviceLd.description[ld],
                "serviceType": serviceLd.serviceType,
                "areaServed": serviceLd.areaServed,
                "provider": { "@type": "Person", "name": personLd.name, "url": baseUrl }
            },
            ...colleaguesLd.map((c) => ({
                "@type": "Person",
                "@id": c.id,
                "name": c.name,
                "url": c.url,
                "jobTitle": c.jobTitle[ld],
                "sameAs": c.sameAs
            }))
        ]
    };

    // JSON-LD has a single source of truth: the build-time prerender bakes a
    // <script id="ld-json"> into the static HTML (what crawlers read). Here we
    // keep that one element in sync on client-side navigation — and create it in
    // dev, where there is no prerender. We deliberately do NOT emit JSON-LD via
    // react-helmet: react-helmet@6 mangles <script> bodies, which previously
    // shipped an incomplete duplicate (missing Service + knows).
    const ldString = JSON.stringify(structuredData);
    useEffect(() => {
        let el = document.getElementById('ld-json');
        if (!el) {
            el = document.createElement('script');
            el.type = 'application/ld+json';
            el.id = 'ld-json';
            document.head.appendChild(el);
        }
        el.textContent = ldString;
    }, [ldString]);

    return (
        <Helmet>
            <html lang={currentLang} />
            <title>{title}</title>
            <meta name="description" content={description} />
            {keywords.length > 0 && <meta name="keywords" content={keywords.join(',')} />}
            <link rel="canonical" href={currentUrl} />

            {/* Hreflang */}
            <link rel="alternate" href={currentUrl} hrefLang={currentLang} />
            <link rel="alternate" href={altUrl} hrefLang={altLang} />
            <link rel="alternate" href={`${baseUrl}/`} hrefLang="x-default" />

            {/* Open Graph */}
            <meta property="og:type" content={type} />
            <meta property="og:url" content={currentUrl} />
            <meta property="og:title" content={title} />
            <meta property="og:description" content={description} />
            <meta property="og:site_name" content="János Mészáros Portfolio" />
            <meta property="og:locale" content={currentLang === 'en' ? 'en_US' : 'hu_HU'} />
            <meta property="og:locale:alternate" content={currentLang === 'en' ? 'hu_HU' : 'en_US'} />
            <meta property="og:image" content={`${baseUrl}/profile.webp`} />
            <meta property="og:image:width" content="400" />
            <meta property="og:image:height" content="400" />

            {/* Twitter */}
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:creator" content="@janosmeszaros" />
            <meta name="twitter:title" content={title} />
            <meta name="twitter:description" content={description} />
            <meta name="twitter:image" content={`${baseUrl}/profile.webp`} />

            {/* Structured data (JSON-LD) is injected via useEffect into #ld-json,
                not here — see the comment above. */}
        </Helmet>
    )
}
