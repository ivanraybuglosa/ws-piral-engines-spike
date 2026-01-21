import type { PiletApi } from 'piral-shell';
import { TerminationsApp } from './TerminationsApp';

export function setup(app: PiletApi) {
  app.registerPage('/terminations/', TerminationsApp);
  app.registerPage('/terminations/new', TerminationsApp);
  app.registerPage('/terminations/:id', TerminationsApp);
  app.registerPage('/terminations/:id/edit', TerminationsApp);
}
