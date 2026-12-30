// Entry point. The router imports every tool and renders the current route.
import './app/router.js';
import { watchReminders } from './calendar/remind.js';

watchReminders();
