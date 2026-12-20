import { HttpError, json } from './lib/http.js';
import { requireUser } from './lib/auth.js';
import { login, logout, me, signup } from './routes/auth.js';
import {
  createStudent,
  getStudentMastery,
  getStudentState,
  listStudents,
  savePlacement,
  studentLogin,
  updateStudent,
} from './routes/students.js';
import {
  createQuestion,
  createSessionRoute,
  cronWeeklyReports,
  finishSession,
  generateReport,
  getCurriculum,
  getDashboard,
  listReports,
  submitAttempt,
} from './routes/learning.js';
import { fanOutWeeklyReports } from './lib/reports.js';

function health() {
  return json({ ok: true, service: 'mathpal', time: new Date().toISOString() });
}

const ROUTES = [
  { method: 'GET', pattern: /^\/api\/health$/, handler: health, public: true },
  { method: 'POST', pattern: /^\/api\/auth\/signup$/, handler: signup, public: true },
  { method: 'POST', pattern: /^\/api\/auth\/login$/, handler: login, public: true },
  { method: 'POST', pattern: /^\/api\/auth\/logout$/, handler: logout, public: true },
  { method: 'GET', pattern: /^\/api\/auth\/me$/, handler: me },
  { method: 'GET', pattern: /^\/api\/curriculum$/, handler: getCurriculum },
  { method: 'GET', pattern: /^\/api\/students$/, handler: listStudents },
  { method: 'POST', pattern: /^\/api\/students$/, handler: createStudent },
  { method: 'POST', pattern: /^\/api\/students\/login$/, handler: studentLogin },
  { method: 'PATCH', pattern: /^\/api\/students\/([^/]+)$/, handler: updateStudent },
  { method: 'GET', pattern: /^\/api\/students\/([^/]+)\/state$/, handler: getStudentState },
  { method: 'GET', pattern: /^\/api\/students\/([^/]+)\/mastery$/, handler: getStudentMastery },
  { method: 'POST', pattern: /^\/api\/students\/([^/]+)\/placement$/, handler: savePlacement },
  { method: 'POST', pattern: /^\/api\/sessions$/, handler: createSessionRoute },
  { method: 'POST', pattern: /^\/api\/questions$/, handler: createQuestion },
  { method: 'POST', pattern: /^\/api\/attempts$/, handler: submitAttempt },
  { method: 'POST', pattern: /^\/api\/sessions\/([^/]+)\/finish$/, handler: finishSession },
  { method: 'GET', pattern: /^\/api\/reports$/, handler: listReports },
  { method: 'POST', pattern: /^\/api\/reports\/generate$/, handler: generateReport },
  { method: 'GET', pattern: /^\/api\/dashboard$/, handler: getDashboard },
  { method: 'POST', pattern: /^\/api\/cron\/weekly-reports$/, handler: cronWeeklyReports, public: true },
];

async function handleApi(request, env, ctx, url) {
  let pathMatched = false;
  for (const route of ROUTES) {
    const match = route.pattern.exec(url.pathname);
    if (!match) continue;
    pathMatched = true;
    if (route.method !== request.method) continue;

    const user = route.public ? null : await requireUser(request, env);
    const params = match.slice(1).map((value) => decodeURIComponent(value));
    return route.handler({
      request,
      env,
      url,
      user,
      params,
      waitUntil: (promise) => ctx.waitUntil(promise),
    });
  }
  if (pathMatched) throw new HttpError(405, 'Method not allowed.');
  throw new HttpError(404, 'Not found.');
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (!url.pathname.startsWith('/api/')) {
      // Static assets normally never reach the Worker (see run_worker_first
      // in wrangler.toml), but fall back to the assets binding just in case.
      return env.ASSETS.fetch(request);
    }

    try {
      return await handleApi(request, env, ctx, url);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, err.status);
      console.error('Unhandled API error:', err);
      return json({ error: 'Something went wrong on the server. Please try again.' }, 500);
    }
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(
      fanOutWeeklyReports(env).catch((err) => {
        console.error('Weekly reports cron failed:', err);
      }),
    );
  },
};
