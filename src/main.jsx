import { useEffect, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";

import LanguageWrapper from "./components/LanguageWrapper.jsx";
import ErrorPage from './components/ErrorPage';
import PreLoader from './components/Preloader.jsx'
import { projectPath, readPath } from './config/paths'
import './index.css'

const LayoutForProjects = lazy(() => import('./components/projects/LayoutForProjects'))
const MazeGrid = lazy(() => import('./components/projects/PathFinder/MazeGrid'))
const WeatherApp = lazy(() => import('./components/projects/Weather/WeatherApp'))
const MarkdownPreviewer = lazy(() => import('./components/projects/MarkdownPreviewer/MarkdownPreviewer'))
const ColorGenerator = lazy(() => import('./components/projects/ColorGenerator/ColorGenerator'))
const Calculator = lazy(() => import('./components/projects/Calculator/Calculator'))
const PomodoroTimer = lazy(() => import('./components/projects/PomodoroTimer/PomodoroTimer'))
const MolecularWeight = lazy(() => import('./components/projects/MolecularWeight/MolecularWeight'))
const GroupTesting = lazy(() => import('./components/projects/GroupTesting/GroupTesting'))
const BlackHole = lazy(() => import('./components/projects/BlackHole/BlackHole'))
const TrafficJam = lazy(() => import('./components/projects/TrafficJam/TrafficJam'))
const GameOfLife = lazy(() => import('./components/projects/GameOfLife/GameOfLife'))
const FactoryLine = lazy(() => import('./components/projects/FactoryLine/FactoryLine'))
const CuttingStock = lazy(() => import('./components/projects/CuttingStock/CuttingStock'))
const MeatHeat = lazy(() => import('./components/projects/MeatHeat/MeatHeat'))
const Hourglass = lazy(() => import('./components/projects/Hourglass/Hourglass'))
const SixtyKilometres = lazy(() => import('./components/projects/SixtyKilometres/SixtyKilometres'))
const SkyTime = lazy(() => import('./components/projects/SkyTime/SkyTime'))
const Metronomes = lazy(() => import('./components/projects/Metronomes/Metronomes'))
const TuringPatterns = lazy(() => import('./components/projects/TuringPatterns/TuringPatterns'))
const AntColony = lazy(() => import('./components/projects/AntColony/AntColony'))
const ClayPotBbq = lazy(() => import('./components/projects/ClayPotBbq/ClayPotBbq'))
const MyDevPortfolio = lazy(() => import('./MyDevPortfolio.jsx'))
const Portfolio = lazy(() => import('./components/Portfolio'))

const RedirectBasedOnBrowserLanguage = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const browserLanguage = navigator.language;
      if (browserLanguage.includes('hu')) navigate('/hu/', { replace: true });
      else navigate('/en/', { replace: true });
    }, []);

    return null;
};

const ValidateLanguage = ({ children }) => {
  const { lang } = useParams();
  if (lang !== 'en' && lang !== 'hu') return <ErrorPage />
  return children;
};

// Project pages by English slug; the addresses in both languages are in config/paths.js.
const pages = {
  pathfinder: MazeGrid,
  weather: WeatherApp,
  markdown: MarkdownPreviewer,
  colors: ColorGenerator,
  calculator: Calculator,
  pomodoro: PomodoroTimer,
  molecular: MolecularWeight,
  'group-testing': GroupTesting,
  'black-hole': BlackHole,
  'traffic-jam': TrafficJam,
  'game-of-life': GameOfLife,
  'factory-line': FactoryLine,
  'cutting-stock': CuttingStock,
  'meat-stall': MeatHeat,
  'humanity-hourglass': Hourglass,
  'sixty-kilometres': SixtyKilometres,
  'sky-through-time': SkyTime,
  metronomes: Metronomes,
  'turing-patterns': TuringPatterns,
  'ant-colony': AntColony,
  'clay-pot-bbq': ClayPotBbq,
};

const ProjectPage = () => {
  const { slug } = readPath(useLocation().pathname);
  const Page = slug ? pages[slug] : Portfolio;
  return <Page />;
};

// Unknown address: 404. An old Hungarian one: on to the new (Netlify already
// does this with a 301; this covers the dev server and links inside the app).
const KnownPath = ({ children }) => {
  const { pathname, search, hash } = useLocation();
  const page = readPath(pathname);
  if (!page) return <ErrorPage />;
  const path = projectPath(page.lang, page.slug);
  if (path.slice(0, -1) !== pathname.replace(/\/$/, '')) return <Navigate to={path + search + hash} replace />;
  return children;
};

const router = createBrowserRouter([
  {
    path: '/:lang',
    element: (
      <ValidateLanguage>
        <Suspense fallback={<PreLoader />}>
          <MyDevPortfolio />
        </Suspense>
      </ValidateLanguage>),
    errorElement: <ErrorPage />
  },
  {
    path: '/',
    element: <RedirectBasedOnBrowserLanguage />,
    errorElement: <ErrorPage />
  },
  {
    path: '/:lang/:section/:word?',
    element: (
      <KnownPath>
        <Suspense fallback={<PreLoader />}>
          <LayoutForProjects />
        </Suspense>
      </KnownPath>),
    children: [{ path: '', element: <ProjectPage /> }],
    errorElement: <ErrorPage/>
  },
]);

createRoot(document.getElementById('root')).render(
  <LanguageWrapper>
    <RouterProvider router={router} />
  </LanguageWrapper>
)
