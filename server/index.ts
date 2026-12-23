import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import type { FacultyPermissions, UserAccount } from '../src/types/osa';
import { handleAssistantQuery, type AssistantMessage } from './assistant';
import { OsaDataStore } from './store';

// Load .env.local first (if present), then .env
const rootDir = path.resolve(import.meta.dirname, '..');
const envLocalPath = path.join(rootDir, '.env.local');
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}
dotenv.config({ path: path.join(rootDir, '.env') });

const app = express();
app.use(express.json({ limit: '5mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 5 },
});

const resourceUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 1 },
});

const store = new OsaDataStore();

declare global {
  namespace Express {
    interface Request {
      authUser?: UserAccount | null;
    }
  }
}

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization || '';
  if (header.toLowerCase().startsWith('bearer ')) {
    return header.slice(7).trim();
  }
  return '';
}

async function attachUser(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = extractBearerToken(req);
    if (token) {
      req.authUser = await store.verifyAccessToken(token);
    } else {
      req.authUser = null;
    }
  } catch {
    req.authUser = null;
  }
  next();
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  if (req.authUser.status !== 'active') {
    res.status(403).json({ error: `Account is currently ${req.authUser.status}. Contact OSA Admin.` });
    return;
  }
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.authUser || req.authUser.status !== 'active') {
    res.status(401).json({ error: 'Administrator sign-in required.' });
    return;
  }
  if (req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required for this action.' });
    return;
  }
  next();
}

function requireFacultyOrAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.authUser || req.authUser.status !== 'active') {
    res.status(401).json({ error: 'Sign-in required.' });
    return;
  }
  if (req.authUser.role !== 'admin' && req.authUser.role !== 'faculty') {
    res.status(403).json({ error: 'Faculty or Administrator privileges required.' });
    return;
  }
  next();
}

function requirePermission(perm: keyof FacultyPermissions) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.authUser || req.authUser.status !== 'active') {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (req.authUser.role === 'admin') {
      next();
      return;
    }
    if (req.authUser.role === 'faculty' && req.authUser.permissions?.[perm]) {
      next();
      return;
    }
    res.status(403).json({ error: 'You do not have permission for this OSA administrative action.' });
  };
}

app.use('/api', attachUser);

// Enforce System Maintenance / Shutdown Mode on non-admin API traffic
app.use('/api', async (req, res, next) => {
  try {
    const allowedDuringMaintenance =
      req.path === '/health' ||
      req.path === '/bootstrap' ||
      req.path === '/auth/login' ||
      req.path === '/auth/me' ||
      req.path.startsWith('/personnel/photos/');
    if (allowedDuringMaintenance || req.authUser?.role === 'admin') {
      next();
      return;
    }
    const settings = await store.getSettings();
    if (settings.maintenanceMode) {
      res.status(503).json({
        error:
          settings.maintenanceMessage ||
          'WVSU-CAF OSA CONNECT is currently undergoing scheduled maintenance. Please try again shortly.',
        maintenanceMode: true,
      });
      return;
    }
  } catch {
    // Allow request to proceed if settings lookup fails unexpectedly
  }
  next();
});

// ============================================================================
// Health & Public Bootstrap
// ============================================================================

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, backend: store.getBackendStatus() });
});

app.get('/api/bootstrap', async (req, res) => {
  try {
    const data = await store.getBootstrapData(req.authUser || null);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to load OSA data.' });
  }
});

// ============================================================================
// Authentication Endpoints
// ============================================================================

app.post('/api/auth/login', async (req, res) => {
  try {
    const { identifier, password, expectedRole } = req.body || {};
    const validRole =
      expectedRole === 'student' || expectedRole === 'faculty' || expectedRole === 'admin'
        ? expectedRole
        : undefined;
    const result = await store.login(String(identifier || ''), String(password || ''), validRole);
    res.json(result);
  } catch (err: any) {
    const msg = err?.message || 'Sign-in failed.';
    const status = msg.includes('belongs to') ? 403 : 401;
    res.status(status).json({ error: msg });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, fullName, role, idNumber, programOrDepartment, yearLevel } = req.body || {};
    const safeRole = role === 'faculty' ? 'faculty' : 'student';
    const result = await store.selfRegister({
      email: String(email || ''),
      password: String(password || ''),
      fullName: String(fullName || ''),
      role: safeRole,
      idNumber: String(idNumber || ''),
      programOrDepartment: String(programOrDepartment || ''),
      yearLevel: yearLevel ? String(yearLevel) : undefined,
    });
    res.status(201).json(result);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Registration failed.' });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.authUser, backend: store.getBackendStatus() });
});

app.post('/api/auth/change-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    await store.changeOwnPassword(req.authUser!, String(currentPassword || ''), String(newPassword || ''));
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Unable to update password.' });
  }
});

app.post('/api/auth/logout', (_req, res) => {
  res.json({ ok: true });
});

// ============================================================================
// Admin Account Control & System Settings Endpoints
// ============================================================================

app.get('/api/admin/users', requireAdmin, async (_req, res) => {
  try {
    const users = await store.listUsers();
    res.json({ users });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to load user accounts.' });
  }
});

app.post('/api/admin/users', requireAdmin, async (req, res) => {
  try {
    const user = await store.createUser(req.body, {
      fullName: req.authUser!.fullName,
      role: 'OSA Administrator',
    });
    res.status(201).json({ user });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to create user account.' });
  }
});

app.post('/api/admin/users/bulk-csv', requireAdmin, async (req, res) => {
  try {
    const { csvText, defaultPassword } = req.body || {};
    const summary = await store.bulkImportCsv(
      String(csvText || ''),
      String(defaultPassword || 'WvsuCaf@2026'),
      { fullName: req.authUser!.fullName, role: 'OSA Administrator' },
    );
    res.json(summary);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'CSV import failed.' });
  }
});

app.patch('/api/admin/users/:id', requireAdmin, async (req, res) => {
  try {
    const user = await store.updateUser(String(req.params.id), req.body, {
      id: req.authUser!.id,
      fullName: req.authUser!.fullName,
      role: 'OSA Administrator',
    });
    res.json({ user });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to update account.' });
  }
});

app.post('/api/admin/users/:id/reset-password', requireAdmin, async (req, res) => {
  try {
    const { newPassword, mustChangePassword } = req.body || {};
    await store.resetUserPassword(
      String(req.params.id),
      String(newPassword || ''),
      mustChangePassword !== false,
      { fullName: req.authUser!.fullName, role: 'OSA Administrator' },
    );
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to reset password.' });
  }
});

app.delete('/api/admin/users/:id', requireAdmin, async (req, res) => {
  try {
    await store.deleteUser(String(req.params.id), {
      id: req.authUser!.id,
      fullName: req.authUser!.fullName,
      role: 'OSA Administrator',
    });
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to delete account.' });
  }
});

app.get('/api/settings', async (_req, res) => {
  try {
    const settings = await store.getSettings();
    res.json({ settings });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to load settings.' });
  }
});

app.patch('/api/admin/settings', requireAdmin, async (req, res) => {
  try {
    const settings = await store.updateSettings(req.body, {
      fullName: req.authUser!.fullName,
      role: 'OSA Administrator',
    });
    res.json({ settings });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to update settings.' });
  }
});

// ============================================================================
// OSA Domain Endpoints
// ============================================================================

app.post('/api/announcements', requirePermission('canManageAnnouncements'), async (req, res) => {
  try {
    const item = await store.addAnnouncement(req.body, req.authUser!);
    res.status(201).json({ announcement: item });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to publish announcement.' });
  }
});

app.post('/api/scholarship-programs', requirePermission('canManageScholarships'), async (req, res) => {
  try {
    const program = await store.createScholarshipProgram(req.body || {}, req.authUser!);
    res.status(201).json({ program });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to add scholarship program.' });
  }
});

app.patch('/api/scholarship-programs/:id', requirePermission('canManageScholarships'), async (req, res) => {
  try {
    const program = await store.updateScholarshipProgram(
      String(req.params.id),
      req.body || {},
      req.authUser!,
    );
    res.json({ program });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to update scholarship program.' });
  }
});

app.delete('/api/scholarship-programs/:id', requirePermission('canManageScholarships'), async (req, res) => {
  try {
    await store.deleteScholarshipProgram(String(req.params.id), req.authUser!);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to delete scholarship program.' });
  }
});

app.post(
  '/api/scholarship-programs/:id/file',
  requirePermission('canManageScholarships'),
  resourceUpload.single('file'),
  async (req, res) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please select a PDF or document file to import.' });
        return;
      }
      const program = await store.uploadScholarshipProgramFile(
        String(req.params.id),
        {
          originalname: file.originalname,
          mimetype: file.mimetype,
          size: file.size,
          buffer: file.buffer,
        },
        req.authUser!,
      );
      res.status(201).json({ program });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to import scholarship form file.' });
    }
  },
);

app.delete(
  '/api/scholarship-programs/:id/file',
  requirePermission('canManageScholarships'),
  async (req, res) => {
    try {
      const program = await store.removeScholarshipProgramFile(String(req.params.id), req.authUser!);
      res.json({ program });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to remove attached scholarship file.' });
    }
  },
);

app.get('/api/scholarship-programs/:id/download', async (req, res) => {
  try {
    const { buffer, mimeType, filename } = await store.getScholarshipProgramFileBuffer(
      String(req.params.id),
    );
    const disposition = req.query.preview === '1' ? 'inline' : 'attachment';
    const safeName = filename.replace(/["\r\n]/g, '_');
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
    res.send(buffer);
  } catch (err: any) {
    res.status(404).json({ error: err?.message || 'Scholarship file not found.' });
  }
});

app.post('/api/scholarships/upload', upload.array('files', 5), async (req, res) => {
  try {
    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length === 0) {
      res.status(400).json({ error: 'No files were uploaded.' });
      return;
    }
    const attachments = await store.uploadScholarshipAttachments(
      files.map((f) => ({
        originalname: f.originalname,
        mimetype: f.mimetype,
        size: f.size,
        buffer: f.buffer,
      })),
      req.authUser || null,
    );
    res.status(201).json({ attachments });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'File upload failed.' });
  }
});

app.get('/api/scholarships/:appId/attachments/:attId', requireAuth, async (req, res) => {
  try {
    const { buffer, mimeType, name } = await store.getScholarshipAttachmentBuffer(
      String(req.params.appId),
      String(req.params.attId),
      req.authUser!,
    );
    const disposition = req.query.download === '1' ? 'attachment' : 'inline';
    const safeName = name.replace(/["\r\n]/g, '_');
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
    res.send(buffer);
  } catch (err: any) {
    res.status(403).json({ error: err?.message || 'Unable to access attachment.' });
  }
});

app.post('/api/scholarships', async (req, res) => {
  try {
    const refNo = await store.submitScholarshipApplication(req.body, req.authUser || null);
    res.status(201).json({ refNo });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to submit scholarship application.' });
  }
});

app.patch('/api/scholarships/:id/status', requirePermission('canManageScholarships'), async (req, res) => {
  try {
    const { status, remarks } = req.body || {};
    await store.updateScholarshipStatus(String(req.params.id), status, remarks, req.authUser!);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to update scholarship status.' });
  }
});

app.put('/api/personnel/:id', requirePermission('canManagePersonnel'), async (req, res) => {
  try {
    await store.updatePersonnelMember({ ...req.body, id: String(req.params.id) }, req.authUser!);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to update personnel profile.' });
  }
});

app.post(
  '/api/personnel/:id/photo',
  requirePermission('canManagePersonnel'),
  upload.single('photo'),
  async (req, res) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'No portrait image file provided.' });
        return;
      }
      const photoUrl = await store.uploadPersonnelPhoto(
        String(req.params.id),
        {
          originalname: file.originalname,
          mimetype: file.mimetype,
          size: file.size,
          buffer: file.buffer,
        },
        req.authUser!,
      );
      res.status(201).json({ photoUrl });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to upload personnel photo.' });
    }
  },
);

app.delete('/api/personnel/:id/photo', requirePermission('canManagePersonnel'), async (req, res) => {
  try {
    await store.removePersonnelPhoto(String(req.params.id), req.authUser!);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to remove personnel photo.' });
  }
});

app.get('/api/personnel/photos/:filename', async (req, res) => {
  try {
    const { buffer, mimeType } = await store.getLocalPersonnelPhoto(String(req.params.filename));
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(buffer);
  } catch {
    res.status(404).json({ error: 'Portrait image not found.' });
  }
});

app.post('/api/organizations', requirePermission('canManageOrganizations'), async (req, res) => {
  try {
    const organization = await store.createOrganization(req.body || {}, req.authUser!);
    res.status(201).json({ organization });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to add student organization.' });
  }
});

app.patch('/api/organizations/:id', requirePermission('canManageOrganizations'), async (req, res) => {
  try {
    const organization = await store.updateOrganization(
      String(req.params.id),
      req.body || {},
      req.authUser!,
    );
    res.json({ organization });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to update student organization.' });
  }
});

app.delete('/api/organizations/:id', requirePermission('canManageOrganizations'), async (req, res) => {
  try {
    await store.deleteOrganization(String(req.params.id), req.authUser!);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to delete student organization.' });
  }
});

app.post('/api/organizations/accreditation', async (req, res) => {
  try {
    const { orgName, appType } = req.body || {};
    const refNo = await store.submitOrgAccreditation(String(orgName || ''), String(appType || ''), req.authUser || null);
    res.status(201).json({ refNo });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to submit accreditation packet.' });
  }
});

app.post('/api/proposals', async (req, res) => {
  try {
    const { title, scheduleAndVenue } = req.body || {};
    const refNo = await store.submitActivityProposal(
      String(title || ''),
      String(scheduleAndVenue || ''),
      req.authUser || null,
    );
    res.status(201).json({ refNo });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to submit activity proposal.' });
  }
});

app.patch('/api/proposals/:id/endorse', requireFacultyOrAdmin, async (req, res) => {
  try {
    const { decision, remarks } = req.body || {};
    const safeDecision = decision === 'Returned for Revision' ? 'Returned for Revision' : 'Approved';
    await store.endorseActivityProposal(
      String(req.params.id),
      safeDecision,
      String(remarks || ''),
      req.authUser!,
    );
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to endorse proposal.' });
  }
});

app.post('/api/dormitory/applications', async (req, res) => {
  try {
    const refNo = await store.submitDormitoryApplication(req.body, req.authUser || null);
    res.status(201).json({ refNo });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to submit dormitory application.' });
  }
});

app.post('/api/id-clearances/id', async (req, res) => {
  try {
    const refNo = await store.submitIdRequest(req.body, req.authUser || null);
    res.status(201).json({ refNo });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to submit ID request.' });
  }
});

app.post('/api/id-clearances/permit', async (req, res) => {
  try {
    const refNo = await store.submitPermitRequest(req.body, req.authUser || null);
    res.status(201).json({ refNo });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to submit off-campus permit.' });
  }
});

app.post('/api/portal/requests', async (req, res) => {
  try {
    const { serviceCategory, subject, details } = req.body || {};
    const refNo = await store.submitPortalRequest(
      String(serviceCategory || ''),
      String(subject || ''),
      String(details || ''),
      req.authUser || null,
    );
    res.status(201).json({ refNo });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to submit request.' });
  }
});

app.post('/api/notifications/read-all', requireAuth, async (req, res) => {
  try {
    await store.markAllNotificationsRead(req.authUser!);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to update notifications.' });
  }
});

app.post('/api/audit-logs', async (req, res) => {
  try {
    const { action, personnel, role } = req.body || {};
    await store.logAuditEvent(
      String(action || ''),
      String(personnel || req.authUser?.fullName || 'System User'),
      String(role || req.authUser?.role || 'User'),
    );
    res.status(201).json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to log audit event.' });
  }
});

// ============================================================================
// Enrollment System & Automatic Student Account Provisioning
// ============================================================================

app.patch('/api/enrollments/schema', requirePermission('canManageEnrollment'), async (req, res) => {
  try {
    const fields = await store.updateEnrollmentSchema(req.body?.fields || [], req.authUser!);
    res.json({ fields });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to update enrollment field schema.' });
  }
});

app.post('/api/enrollments', requirePermission('canManageEnrollment'), async (req, res) => {
  try {
    const result = await store.enrollStudent(req.body, req.authUser!);
    res.status(201).json(result);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to enroll student.' });
  }
});

app.post('/api/enrollments/bulk-csv', requirePermission('canManageEnrollment'), async (req, res) => {
  try {
    const { csvText, defaultPassword } = req.body || {};
    const summary = await store.bulkEnrollCsv(
      String(csvText || ''),
      String(defaultPassword || ''),
      req.authUser!,
    );
    res.json(summary);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Bulk enrollment failed.' });
  }
});

app.patch('/api/enrollments/:id', requirePermission('canManageEnrollment'), async (req, res) => {
  try {
    const enrollment = await store.updateEnrollment(String(req.params.id), req.body, req.authUser!);
    res.json({ enrollment });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to update enrollment record.' });
  }
});

app.delete('/api/enrollments/:id', requirePermission('canManageEnrollment'), async (req, res) => {
  try {
    await store.deleteEnrollment(String(req.params.id), req.authUser!);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to delete enrollment record.' });
  }
});

// ============================================================================
// Multifunctional Campus Resources & Download Monitoring
// ============================================================================

app.post('/api/resources', requireFacultyOrAdmin, resourceUpload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please choose a file to upload.' });
      return;
    }
    const { title, description, category, audience } = req.body || {};
    const resource = await store.uploadCampusResource(
      {
        title: String(title || ''),
        description: String(description || ''),
        category: (category || 'Forms') as any,
        audience: (audience || 'All Students & Faculty') as any,
        file: {
          originalname: file.originalname,
          mimetype: file.mimetype,
          size: file.size,
          buffer: file.buffer,
        },
      },
      req.authUser!,
    );
    res.status(201).json({ resource });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to upload resource.' });
  }
});

app.get('/api/resources/:id/download', async (req, res) => {
  try {
    const { buffer, mimeType, filename } = await store.downloadCampusResource(
      String(req.params.id),
      req.authUser || null,
    );
    const disposition = req.query.preview === '1' ? 'inline' : 'attachment';
    const safeName = filename.replace(/["\r\n]/g, '_');
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
    res.send(buffer);
  } catch (err: any) {
    res.status(403).json({ error: err?.message || 'Unable to download resource.' });
  }
});

app.delete('/api/resources/:id', requireFacultyOrAdmin, async (req, res) => {
  try {
    await store.deleteCampusResource(String(req.params.id), req.authUser!);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Unable to delete resource.' });
  }
});

// ============================================================================
// Real-Time Database AI Help Desk Assistant
// ============================================================================

app.post('/api/assistant/chat', async (req, res) => {
  try {
    const { message, history } = req.body || {};
    const safeHistory: AssistantMessage[] = Array.isArray(history)
      ? history
          .filter(
            (h: any) =>
              h &&
              (h.role === 'user' || h.role === 'assistant') &&
              typeof h.content === 'string',
          )
          .slice(-8)
      : [];
    const result = await handleAssistantQuery(
      store,
      req.authUser || null,
      String(message || ''),
      safeHistory,
    );
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Help Desk Assistant could not process your request.' });
  }
});

// ============================================================================
// School AI Chatbot Knowledge Base CRUD (Admin & Faculty)
// ============================================================================

app.post('/api/knowledge', requireFacultyOrAdmin, async (req, res) => {
  try {
    const entry = await store.createKnowledgeEntry(req.body, req.authUser!);
    res.status(201).json({ entry });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to add knowledge article.' });
  }
});

app.patch('/api/knowledge/:id', requireFacultyOrAdmin, async (req, res) => {
  try {
    const entry = await store.updateKnowledgeEntry(String(req.params.id), req.body, req.authUser!);
    res.json({ entry });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to update knowledge article.' });
  }
});

app.delete('/api/knowledge/:id', requireFacultyOrAdmin, async (req, res) => {
  try {
    await store.deleteKnowledgeEntry(String(req.params.id), req.authUser!);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to delete knowledge article.' });
  }
});

// ============================================================================
// Production Static File Serving (built Vite dist/)
// ============================================================================

const distDir = path.join(rootDir, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 3001);

async function startServer() {
  await store.init();
  const server = app.listen(PORT, '0.0.0.0', () => {
    const status = store.getBackendStatus();
    console.log(
      `[WVSU-CAF OSA API] Listening on http://localhost:${PORT} (mode: ${status.mode.toUpperCase()})`,
    );
    if (status.mode === 'mssql') {
      console.log(
        `[WVSU-CAF OSA API] Connected to Somee MS SQL Server: ${status.mssqlServer} / ${status.mssqlDatabase}`,
      );
    } else if (status.mode === 'local') {
      console.log(
        '[WVSU-CAF OSA API] Running in Local Fallback Mode. Add MSSQL_CONNECTION_STRING (or MSSQL_SERVER, MSSQL_DATABASE, MSSQL_USER, MSSQL_PASSWORD) to connect your Somee SQL Server database.',
      );
    }
  });

  const shutdown = async () => {
    server.close();
    await store.close();
    process.exit(0);
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('[WVSU-CAF OSA API] Fatal startup error:', err);
  process.exit(1);
});
