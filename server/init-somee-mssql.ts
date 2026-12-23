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
  await store.init();
  const status = store.getBackendStatus();

  if (status.mode !== 'mssql') {
    console.error('❌ Somee MS SQL Server is not connected.');
    if (status.mssqlError) {
      console.error('   Error:', status.mssqlError);
    } else {
      console.error(
        '   Set MSSQL_CONNECTION_STRING (or MSSQL_SERVER, MSSQL_DATABASE, MSSQL_USER, MSSQL_PASSWORD) in .env.local first.',
      );
    }
    process.exit(1);
  }

  console.log(`✅ Connected to Somee MS SQL Server: ${status.mssqlServer} / ${status.mssqlDatabase}`);
  console.log('✅ All 17 WVSU-CAF OSA tables are initialized and seeded.');
  await store.close();
}

main().catch((err) => {
  console.error('❌ Somee initialization failed:', err?.message || err);
  process.exit(1);
});
