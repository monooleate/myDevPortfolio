import { useEffect, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider, useNavigate, useParams } from "react-router-dom";

import LanguageWrapper from "./components/LanguageWrapper.jsx";
import ErrorPage from './components/ErrorPage';
import PreLoader from './components/Preloader.jsx'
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
    path: '/:lang/projects',
    element: (
      <ValidateLanguage>
        <Suspense fallback={<PreLoader />}>
          <LayoutForProjects />
        </Suspense>
     </ValidateLanguage>),
    children: [
      {
        path:'',
        element: <Portfolio />
      },
      {
        path:'pathfinder',
        element: <MazeGrid />
      },
      {
        path:'weather',
        element: <WeatherApp />
      },
      {
        path:'markdown',
        element: <MarkdownPreviewer />
      },
      {
        path:'colors',
        element: <ColorGenerator />
      },
      {
        path:'calculator',
        element: <Calculator />
      },
      {
        path:'pomodoro',
        element: <PomodoroTimer />
      },
      {
        path:'molecular',
        element: <MolecularWeight />
      },
      {
        path:'group-testing',
        element: <GroupTesting />
      },
      {
        path:'black-hole',
        element: <BlackHole />
      },
      {
        path:'traffic-jam',
        element: <TrafficJam />
      },
      {
        path:'game-of-life',
        element: <GameOfLife />
      },
      {
        path:'factory-line',
        element: <FactoryLine />
      },
      {
        path:'cutting-stock',
        element: <CuttingStock />
      },
      {
        path:'meat-stall',
        element: <MeatHeat />
      },
      {
        path:'humanity-hourglass',
        element: <Hourglass />
      },
      {
        path:'metronomes',
        element: <Metronomes />
      },
      {
        path:'turing-patterns',
        element: <TuringPatterns />
      },
      {
        path:'ant-colony',
        element: <AntColony />
      },
      {
        path:'clay-pot-bbq',
        element: <ClayPotBbq />
      },
    ],
    errorElement: <ErrorPage/>
  },
]);

createRoot(document.getElementById('root')).render(
  <LanguageWrapper>
    <RouterProvider router={router} />
  </LanguageWrapper>
)
