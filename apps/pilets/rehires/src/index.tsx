import type { PiletApi } from 'piral-shell';
import { RehiresApp } from './RehiresApp';

export function setup(app: PiletApi) {
  app.registerPage('/rehires/', RehiresApp);
  app.registerPage('/rehires/new', RehiresApp);
  app.registerPage('/rehires/:id', RehiresApp);
  app.registerPage('/rehires/:id/edit', RehiresApp);
}
