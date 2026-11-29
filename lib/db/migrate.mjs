import pg from 'pg';

const { Client } = pg;
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('migrate: DATABASE_URL is required');
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function connectWithRetry(attempts = 10, delayMs = 2000) {
  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const client = new Client({ connectionString: databaseUrl });

    try {
      await client.connect();
      return client;
    } catch (error) {
      lastError = error;
      await client.end().catch(() => {});
      console.error(`migrate: database not ready (attempt ${attempt}/${attempts}): ${error.message}`);
      if (attempt < attempts) {
        await sleep(delayMs);
      }
    }
  }

  throw lastError;
}

let exitCode = 0;
let client;

try {
  client = await connectWithRetry();
  await client.query('SELECT 1');

  // Placeholder schema and seed. Ticket #5 replaces this with the real migrations.
  await client.query(`
    CREATE TABLE IF NOT EXISTS _bootstrap (
      id integer PRIMARY KEY,
      note text NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await client.query(
    `INSERT INTO _bootstrap (id, note)
     VALUES (1, 'Docker stack migration placeholder; schema lands in ticket #5')
     ON CONFLICT (id) DO UPDATE SET note = EXCLUDED.note, updated_at = now()`
  );

  const { rows } = await client.query('SELECT note FROM _bootstrap WHERE id = 1');
  console.log(`migrate: database reachable; placeholder migration and seed applied: ${rows[0].note}`);
} catch (error) {
  console.error(`migrate: failed: ${error.message}`);
  exitCode = 1;
} finally {
  if (client) {
    await client.end().catch(() => {});
  }
}

process.exit(exitCode);
