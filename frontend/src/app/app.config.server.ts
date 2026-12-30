import { ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { SERVER_ROUTES } from './app.routes.server';

export const serverConfig: ApplicationConfig = {
  providers: [provideServerRendering(withRoutes(SERVER_ROUTES))],
};
