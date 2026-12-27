import { lazy, Suspense, type ComponentType } from 'react';
import { Navigate, type RouteObject } from 'react-router';
import { Loading } from './components/Loading.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { PageFailed } from './pages/PageFailed.tsx';
import { Shell } from './shell/Shell.tsx';
import { Titled } from './shell/Titled.tsx';

export const routes: RouteObject[] = [
  {
    element: <Shell />,
    children: [
      { index: true, element: <Navigate to="/reach-map" replace /> },
      page('/reach-map', 'Reach map', () => import('./pages/ReachMap.tsx')),
      page('/on-the-go', 'On the go', () => import('./pages/OnTheGo.tsx')),
      page('/about', 'About', () => import('./pages/About.tsx')),
      {
        path: '*',
        element: (
          <Titled title="Page not found">
            <NotFound />
          </Titled>
        ),
      },
    ],
  },
];

function page(
  path: string,
  name: string,
  load: () => Promise<{ default: ComponentType }>,
): RouteObject {
  const Content = lazy(load);
  return {
    path,
    element: (
      <Titled title={name}>
        <Suspense key={path} fallback={<Loading>Loading {name}</Loading>}>
          <Content />
        </Suspense>
      </Titled>
    ),
    errorElement: (
      <Titled title={name}>
        <PageFailed name={name} />
      </Titled>
    ),
  };
}
