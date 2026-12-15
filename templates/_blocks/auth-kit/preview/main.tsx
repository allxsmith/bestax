import '@allxsmith/bestax-bulma/bestax.css';
import { configureAuth, startApp } from './blocks/auth-kit';
import { createAppRouter } from './router.tsx';

// The auth kit on its own, in an invented workspace app.
configureAuth({ appId: 'auth-kit-preview', appName: 'Larkspur' });

void startApp(createAppRouter);
