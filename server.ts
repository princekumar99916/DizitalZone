import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  issueSessionToken,
  requireAdmin,
  updateAdminCredentials,
  verifyAdminCredentials,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  addIssueReport,
  addMovieRequest,
  createMovie,
  deleteIssueReport,
  deleteMovie,
  deleteMovieRequest,
  getMovieRequestsByIds,
  getPublicSiteData,
  incrementDownloadCount,
  loadSiteData,
  registerSseClient,
  saveUploadedPoster,
  UPLOADS_DIR,
  updateIssueStatus,
  updateMovie,
  updateMovieRequestStatus,
  updatePages,
  updateSettings,
} from './server/store.ts';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '6mb' }));

  // Serve admin-uploaded poster images with path confinement
  app.get('/uploads/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename || '');
    const resolved = path.resolve(UPLOADS_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.sendFile(resolved);
  });

  // Public site snapshot
  app.get('/api/site', (_req, res) => {
    res.json(getPublicSiteData());
  });

  // Real-time Server-Sent Events stream for multi-device instant sync
  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const initial = JSON.stringify(getPublicSiteData());
    res.write(`event: site-update\ndata: ${initial}\n\n`);
    registerSseClient(res);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
    });
  });

  // Public movie request submission & personal request status lookup
  app.post('/api/requests', (req, res) => {
    const result = addMovieRequest(req.body || {});
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ request: result.request });
  });

  app.post('/api/requests/lookup', (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.slice(0, 50) : [];
    const requests = getMovieRequestsByIds(ids);
    res.json({ requests });
  });

  // Public issue report submission (email required)
  app.post('/api/issues', (req, res) => {
    const result = addIssueReport(req.body || {});
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({
      issue: {
        id: result.issue.id,
        issueType: result.issue.issueType,
        subject: result.issue.subject,
        description: result.issue.description,
        status: result.issue.status,
        createdAt: result.issue.createdAt,
      },
    });
  });

  // Public download counter
  app.post('/api/movies/:id/track-download', (req, res) => {
    const updated = incrementDownloadCount(req.params.id);
    if (!updated) {
      res.status(404).json({ error: 'Movie not found' });
      return;
    }
    res.json({ downloadCount: updated.downloadCount });
  });

  // Admin authentication
  app.post('/api/auth/login', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!username.trim() || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }
    const check = verifyAdminCredentials(username, password);
    if (!check.ok) {
      res.status(401).json({ error: 'Invalid admin username or password.' });
      return;
    }
    const token = issueSessionToken(check.username);
    res.json({ token, username: check.username });
  });

  app.get('/api/auth/me', requireAdmin, (req: AuthenticatedRequest, res) => {
    res.json({ username: req.adminUser || 'PRINCE' });
  });

  app.post('/api/auth/change-credentials', requireAdmin, (req: AuthenticatedRequest, res) => {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newUsername = typeof req.body?.newUsername === 'string' ? req.body.newUsername : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!currentPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Current password and a new password (min 6 chars) are required.' });
      return;
    }
    const ok = updateAdminCredentials(currentPassword, newUsername, newPassword);
    if (!ok) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    const token = issueSessionToken(newUsername.trim() || req.adminUser || 'PRINCE');
    res.json({ ok: true, token, username: newUsername.trim() || req.adminUser || 'PRINCE' });
  });

  // Protected Admin routes
  app.get('/api/admin/data', requireAdmin, (_req, res) => {
    res.json(loadSiteData());
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const settings = updateSettings(req.body || {});
    res.json({ settings });
  });

  app.put('/api/admin/pages', requireAdmin, (req, res) => {
    const pages = updatePages(req.body || {});
    res.json({ pages });
  });

  app.post('/api/admin/movies', requireAdmin, (req, res) => {
    const result = createMovie(req.body || {});
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ movie: result.movie });
  });

  app.put('/api/admin/movies/:id', requireAdmin, (req, res) => {
    const result = updateMovie(String(req.params.id), req.body || {});
    if (!result.ok) {
      res.status(result.error === 'Movie not found.' ? 404 : 400).json({ error: result.error });
      return;
    }
    res.json({ movie: result.movie });
  });

  app.delete('/api/admin/movies/:id', requireAdmin, (req, res) => {
    const ok = deleteMovie(String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'Movie not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/upload-poster', requireAdmin, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const result = saveUploadedPoster(dataUrl);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ url: result.url });
  });

  app.patch('/api/admin/requests/:id', requireAdmin, (req, res) => {
    const status = req.body?.status;
    if (status !== 'Pending' && status !== 'Fulfilled' && status !== 'Closed') {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const updated = updateMovieRequestStatus(String(req.params.id), status);
    if (!updated) {
      res.status(404).json({ error: 'Request not found.' });
      return;
    }
    res.json({ request: updated });
  });

  app.delete('/api/admin/requests/:id', requireAdmin, (req, res) => {
    const ok = deleteMovieRequest(String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'Request not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.patch('/api/admin/issues/:id', requireAdmin, (req, res) => {
    const status = req.body?.status;
    if (status !== 'Open' && status !== 'In Review' && status !== 'Resolved') {
      res.status(400).json({ error: 'Invalid issue status.' });
      return;
    }
    const updated = updateIssueStatus(String(req.params.id), status);
    if (!updated) {
      res.status(404).json({ error: 'Issue report not found.' });
      return;
    }
    res.json({ issue: updated });
  });

  app.delete('/api/admin/issues/:id', requireAdmin, (req, res) => {
    const ok = deleteIssueReport(String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'Issue report not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Vite dev middleware or production static assets
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Ensure initial store exists on boot
  loadSiteData();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DizitalZone server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
