import * as React from 'react';
import { Outlet, RouterProvider, createRootRoute, createRoute, createRouter } from '@tanstack/react-router';
import { EditPage } from './pages/edit';
import { IndexPage } from './pages/index';
import { NewPage } from './pages/new';
import { ShowPage } from './pages/show';

const rootRoute = createRootRoute({
  component: () => (
    <div style={{ padding: 0 }}>
      <Outlet />
    </div>
  ),
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: IndexPage,
});

const newRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/new',
  component: NewPage,
});

function ShowRouteComponent() {
  const { id } = showRoute.useParams();
  return <ShowPage id={id} />;
}

function EditRouteComponent() {
  const { id } = editRoute.useParams();
  return <EditPage id={id} />;
}

const showRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/$id',
  component: ShowRouteComponent,
});

const editRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/$id/edit',
  component: EditRouteComponent,
});

const routeTree = rootRoute.addChildren([indexRoute, newRoute, editRoute, showRoute]);

const router = createRouter({
  routeTree,
  basepath: '/new_hires',
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

export function NewHiresApp() {
  return <RouterProvider router={router} />;
}
