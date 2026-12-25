import { Outlet, useParams, useLocation } from "react-router-dom";
import { useEffect, useState, useContext } from 'react';
import { useIntl } from 'react-intl';
import { appliedConfig } from "../../config/dataConfig";
import { projectPages } from "../../config/seoContent";
import { Context } from "../LanguageWrapper";
import Magyar from '../../lang/hu.json';
import English from '../../lang/en.json';

import Header from './HeaderForLayout'
import Footer from './FooterForLayout'
import CertificatesModal from '../CertificatesModal'
import SEO from '../SEO'

// Per-project title/description keys live in config/seoContent.js
// (projectPages), shared with the build-time prerender.
function ProjectsSEO({ lang }) {
  const intl = useIntl();
  const location = useLocation();
  // last non-empty segment, e.g. '/en/projects/weather' -> 'weather'
  const slug = location.pathname.split('/').filter(Boolean).pop();
  const cfg = projectPages[slug];

  const title = cfg
    ? `${intl.formatMessage({ id: cfg.titleKey })} | ${intl.formatMessage({ id: 'myName' })}`
    : `${intl.formatMessage({ id: 'navProjects', defaultMessage: 'Projects' })} | ${intl.formatMessage({ id: 'myName' })}`;
  const description = cfg
    ? intl.formatMessage({ id: cfg.descKey })
    : intl.formatMessage({ id: 'portfolioIntro' });

  const page = { type: cfg?.ldType || (cfg ? 'WebPage' : 'CollectionPage'), about: cfg?.about };
  return <SEO title={title} description={description} lang={lang} page={page} />;
}

export default function Layout_Project() {
  const context = useContext(Context);
  const { lang } = useParams();

  useEffect(() => {
    if (lang === "en") {
      context.setLocale('en');
      context.setMessages(English);
    } else {
      context.setLocale('hu');
      context.setMessages(Magyar);
    }
  }, [lang]);
  const [appliedDark, setAppliedDark] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    if (saved !== null) return saved === 'true';
    return appliedConfig.isDarkTheme;
  });
  const adjustAppliedDark = () => {
    setAppliedDark(prev => {
      localStorage.setItem('darkMode', String(!prev));
      return !prev;
    });
  };

  useEffect(() => {
    if (localStorage.getItem('darkMode') !== null) return;
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
    if (prefersDark.matches) setAppliedDark(true);
    const handler = (event) => setAppliedDark(event.matches);
    prefersDark.addEventListener("change", handler);
    return () => prefersDark.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (appliedDark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [appliedDark])

  const [isOpen, setIsOpen] = useState(false);
  const closeModal = () => setIsOpen(false);
  const openModal = () => setIsOpen(true);

  return (
    <>
      <ProjectsSEO lang={lang} />
      <Header appliedDark={appliedDark} adjustAppliedDark={adjustAppliedDark} openModal={openModal} />
      <div className="relative top-16 min-h-[88vh] bg-uni-bg">
        {/* for pages that draw on a canvas and need the theme in JavaScript */}
        <Outlet context={{ dark: appliedDark }} />
      </div>
      <div className="mt-16 w-full">
        <Footer />
      </div>
      <CertificatesModal isOpen={isOpen} closeModal={closeModal} />
    </>
  )
}
