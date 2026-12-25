import { useEffect, useLayoutEffect } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { errorCss, errorHtml, applySavedTheme } from '../errorPages/errorPage';
import Magyar from '../lang/hu.json';
import English from '../lang/en.json';

// Shown for unknown addresses (404) and for errors thrown while rendering or
// loading a page (500). It reads the message files directly instead of using
// react-intl, so it still works when the rest of the app does not.
export default function ErrorPage() {
  const error = useRouteError();
  // No error = an unknown language segment (ValidateLanguage in main.jsx).
  const notFound = !error || (isRouteErrorResponse(error) && error.status === 404);
  const code = notFound ? 404 : 500;

  const first = window.location.pathname.split('/')[1];
  const lang = first === 'hu' || (first !== 'en' && navigator.language.includes('hu')) ? 'hu' : 'en';
  const t = lang === 'hu' ? Magyar : English;

  let path = window.location.pathname;
  try { path = decodeURI(path); } catch { /* malformed escape: show it as it is */ }

  // The layout that normally sets the theme is not there on this page.
  useLayoutEffect(() => {
    applySavedTheme();
    return () => document.documentElement.classList.remove('light');
  }, []);

  useEffect(() => {
    if (error && !notFound) console.error(error);
    document.title = `${notFound ? t.err404Code : t.err500Code} | ${t.myName}`;
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex';
    document.head.append(robots);
    return () => robots.remove();
  }, [error, notFound, t]);

  return (
    <>
      <style>{errorCss}</style>
      {/* our own template; the only outside value (the path) is escaped in errorHtml */}
      <div dangerouslySetInnerHTML={{ __html: errorHtml(code, lang, t, path) }} />
    </>
  );
}
