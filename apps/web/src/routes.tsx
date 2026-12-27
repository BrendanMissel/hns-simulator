import { lazy, Suspense, type ComponentType } from 'react';
import { Navigate, type RouteObject } from 'react-router';
import { Loading } from './components/Loading.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { PageFailed } from './pages/PageFailed.tsx';
import { Shell } from './shell/Shell.tsx';
import { Titled } from './shell/Titled.tsx';
import { about, onTheGo, reachMap } from './site-map.ts';

export const routes: RouteObject[] = [
  {
    element: <Shell />,
    children: [
      { index: true, element: <Navigate to={reachMap.path} replace /> },
      page(reachMap, () => import('./pages/ReachMap.tsx')),
      page(onTheGo, () => import('./pages/OnTheGo.tsx')),
      page(about, () => import('./pages/About.tsx')),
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
  { path, name }: { path: string; name: string },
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
