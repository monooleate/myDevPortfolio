import { useEffect } from 'react';
import { Helmet } from 'react-helmet'
import { useLocation, useParams } from 'react-router-dom';
import { pathIn, readPath } from '../config/paths';
import { SITE_URL, SITE_NAME, buildLdGraph, ogImagePath, OG_SIZE } from '../config/seoContent';

// `page` (optional): { type?, about? } — adds a sub-page node to the JSON-LD
// graph (name/description/url are filled from the props below).
export default function SEO({ title, description, type = 'website', keywords = [], lang, page }) {
    const location = useLocation();
    const { lang: paramLang } = useParams();
    const currentLang = lang || paramLang || 'en';
    const altLang = currentLang === 'en' ? 'hu' : 'en';
    const baseUrl = SITE_URL;
    const ld = currentLang === 'hu' ? 'hu' : 'en';

    // Final (200) URL form is the trailing-slash one: Netlify serves the
    // prerendered dist/<path>/index.html and 301s the slash-less form. Canonical,
    // hreflang and og:url must all use that exact URL.
    const rawPath = location.pathname || '/';
    const normalizedPath = rawPath.endsWith('/') ? rawPath : `${rawPath}/`;

    const project = readPath(normalizedPath);
    const currentUrl = `${baseUrl}${normalizedPath}`;
    const ogImage = `${baseUrl}${ogImagePath(ld, project ? project.slug || 'projects' : 'home')}`;
    const altUrl = `${baseUrl}${pathIn(altLang, normalizedPath)}`;

    const structuredData = buildLdGraph(
        ld,
        page ? { ...page, url: currentUrl, name: title, description } : undefined,
    );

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
            <link rel="alternate" href={`${baseUrl}${pathIn('en', normalizedPath)}`} hrefLang="x-default" />

            {/* Open Graph */}
            <meta property="og:type" content={type} />
            <meta property="og:url" content={currentUrl} />
            <meta property="og:title" content={title} />
            <meta property="og:description" content={description} />
            <meta property="og:site_name" content={SITE_NAME} />
            <meta property="og:locale" content={currentLang === 'en' ? 'en_US' : 'hu_HU'} />
            <meta property="og:locale:alternate" content={currentLang === 'en' ? 'hu_HU' : 'en_US'} />
            <meta property="og:image" content={ogImage} />
            <meta property="og:image:width" content={String(OG_SIZE.width)} />
            <meta property="og:image:height" content={String(OG_SIZE.height)} />
            <meta property="og:image:alt" content={title} />

            {/* Twitter */}
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:creator" content="@janosmeszaros" />
            <meta name="twitter:title" content={title} />
            <meta name="twitter:description" content={description} />
            <meta name="twitter:image" content={ogImage} />

            {/* Structured data (JSON-LD) is injected via useEffect into #ld-json,
                not here — see the comment above. */}
        </Helmet>
    )
}
