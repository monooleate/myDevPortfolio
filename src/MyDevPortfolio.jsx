import { useState, useEffect, useContext, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { appliedConfig } from "./config/dataConfig.js";
import { seoMeta } from "./config/seoContent.js";
import { Context } from "./components/LanguageWrapper.jsx";

import './MyDevPortfolio.css'
import AboutMe from './components/AboutMe.jsx'
import Books from './components/Books.jsx'
import CertificatesModal from './components/CertificatesModal.jsx'
import Colleagues from './components/Colleagues.jsx'
import ContactMe from './components/ContactMe.jsx'
import DomainCredibility from './components/DomainCredibility.jsx'
import Footer from './components/Footer.jsx'
import Header from './components/Header.jsx'
import HireMe from './components/HireMe.jsx'
import Intro from './components/Intro.jsx'
import Portfolio from './components/Portfolio.jsx'
import Resume from './components/Resume.jsx'
import ScrollToTop from './components/ScrollToTop.jsx'
import SEO from './components/SEO'

import Magyar from './lang/hu.json';
import English from './lang/en.json';

export default function MyDevPortfolio() {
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

  const context = useContext(Context);
  const { lang } = useParams()

  useEffect(() => {
    if (lang === "en") {
      context.setLocale('en')
      context.setMessages(English)
    } else {
      context.setLocale("hu")
      context.setMessages(Magyar)
    }
    // Keep the runtime <html lang> in sync with the route (react-helmet does
    // not reliably apply html attributes); the prerendered files already set it.
    document.documentElement.lang = lang === 'hu' ? 'hu' : 'en';
  }, [lang])

  const contentRef = useRef(null);

  useEffect(() => {
    const el = document.getElementById('content');
    if (!el) return;
    contentRef.current = el;

    // Handle #hash navigation (e.g. from project pages linking to #contact)
    const hash = window.location.hash;
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        setTimeout(() => target.scrollIntoView({ behavior: 'smooth' }), 300);
        return; // Skip scroll restoration when navigating to a hash
      }
    }

    const saved = sessionStorage.getItem('scrollPos');
    if (saved) el.scrollTop = parseInt(saved);
    const onScroll = () => sessionStorage.setItem('scrollPos', String(el.scrollTop));
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  let [isOpen, setIsOpen] = useState(false)
  const closeModal = () => setIsOpen(false)
  const openModal = () => setIsOpen(true)

  const meta = seoMeta[lang === 'hu' ? 'hu' : 'en'];
  const seoTitle = meta.title;
  const seoDesc = meta.description;

  return (
    <>
      <SEO
        title={seoTitle}
        description={seoDesc}
        type='website'
        keywords={meta.keywords}
        lang={lang}
      />
      <div id='void' className='min-h-screen bg-uni-bg'>
        <div id='main-wrapper' className='m-auto max-w-[700px] md:flex md:gap-2 md:max-w-[1250px] md:min-w-[500px] xl:h-[100vh] xl:m-auto xl:min-h-[600px]'>
          <Header appliedDark={appliedDark} adjustAppliedDark={adjustAppliedDark} />
          <main id='main' className='mt-16 md:max-xl:mt-0 md:max-xl:pt-5 xl:my-auto xl:flex xl:pt-0'>
            <Intro openModal={openModal}/>
            <section id='content' className='bg-uni-fill text-uni-text
            xl:relative xl:inline-block xl:float-left xl:rounded-xl xl:min-w-[400px] xl:top-[10px] xl:left-[-5px] xl:max-w-[1200px] xl:min-h-[250px] xl:h-[75vh] xl:max-h-[580px] xl:overflow-y-auto xl:overflow-x-hidden'>
              <AboutMe />
              <DomainCredibility />
              <Resume />
              <Portfolio />
              <HireMe />
              <Colleagues />
              <Books />
              <ContactMe />
              <Footer />
              <CertificatesModal isOpen={isOpen} closeModal={closeModal} openModal={openModal} />
              <ScrollToTop />
            </section>
          </main>
        </div>
      </div>
    </>
  )
}
