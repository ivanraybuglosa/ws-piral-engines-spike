import type { PiletApi } from 'piral-shell';
import { NewHiresApp } from './NewHiresApp';

export function setup(app: PiletApi) {
  // Explicitly register the required routes.
  // (Piral uses path-to-regexp; keeping them explicit avoids wildcard surprises.)
  app.registerPage('/new_hires/', NewHiresApp);
  app.registerPage('/new_hires/new', NewHiresApp);
  app.registerPage('/new_hires/:id', NewHiresApp);
  app.registerPage('/new_hires/:id/edit', NewHiresApp);
}
