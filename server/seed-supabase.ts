/**
 * One-time seed helper for a fresh Supabase project.
 * Run AFTER executing supabase/schema.sql and filling in .env.local:
 *   npx tsx server/seed-supabase.ts
 */
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { OsaDataStore } from './store';

const rootDir = path.resolve(import.meta.dirname, '..');
const envLocalPath = path.join(rootDir, '.env.local');
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}
dotenv.config({ path: path.join(rootDir, '.env') });

async function main() {
  const store = new OsaDataStore();
  if (!store.isSupabaseMode()) {
    console.error(
      'ERROR: Supabase credentials not found in .env.local. Copy .env.example to .env.local and fill in SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY first.',
    );
    process.exit(1);
  }

  const accounts = [
    {
      email: 'admin@wvsu.edu.ph',
      password: process.env.INITIAL_ADMIN_PASSWORD || 'Admin@2026',
      fullName: 'Charie T. Lanada',
      role: 'admin' as const,
      employeeId: 'ADM-2026-001',
      programOrDepartment: 'Office of Student Affairs',
      mustChangePassword: false,
    },
    {
      email: 'ella.larupay@wvsu.edu.ph',
      password: process.env.INITIAL_FACULTY_PASSWORD || 'Faculty@2026',
      fullName: 'Ella Mae L. Larupay',
      role: 'faculty' as const,
      employeeId: 'FAC-2026-001',
      programOrDepartment: 'Department of Agriculture',
      adviserOrg: 'CAF Agro-Society',
      permissions: {
        canManageScholarships: true,
        canManageAnnouncements: true,
        canViewReports: true,
      },
      mustChangePassword: true,
    },
    {
      email: 'maria.santos@wvsu.edu.ph',
      password: process.env.INITIAL_STUDENT_PASSWORD || 'Student@2026',
      fullName: 'Maria Clara Santos',
      role: 'student' as const,
      studentId: '2024-0142-CAF',
      programOrDepartment: 'BS Agriculture',
      yearLevel: '3rd Year',
      adviserOrg: 'CAF Agro-Society (Active)',
      dormAssignment: 'Hall B • Room 204',
      mustChangePassword: true,
    },
  ];

  for (const acc of accounts) {
    try {
      const created = await store.createUser(acc, {
        fullName: 'Supabase Seed Script',
        role: 'System',
      });
      console.log(`Created ${created.role}: ${created.email}`);
    } catch (err: any) {
      console.log(`Skipped ${acc.email}: ${err?.message || err}`);
    }
  }

  console.log('Supabase seed complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
