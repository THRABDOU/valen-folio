import pg from 'pg';
const { Client } = pg;

const connectionString = 'postgresql://postgres:ThrRendy%40202231@aws-0-eu-west-1.pooler.supabase.com:5432/postgres';

const client = new Client({
  connectionString,
  ssl: { 
    rejectUnauthorized: false,
    servername: 'db.iyymeyhusoxmaabawuxt.supabase.co'
  }
});

async function run() {
  await client.connect();
  console.log("Connected to DB!");

  const sql = `
    CREATE TABLE IF NOT EXISTS config (
      id TEXT PRIMARY KEY,
      data JSONB NOT NULL
    );
    
    CREATE TABLE IF NOT EXISTS artworks (
      id TEXT PRIMARY KEY,
      data JSONB NOT NULL
    );

    ALTER TABLE config ENABLE ROW LEVEL SECURITY;
    ALTER TABLE artworks ENABLE ROW LEVEL SECURITY;

    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'config' AND policyname = 'Allow all config') THEN
        CREATE POLICY "Allow all config" ON config FOR ALL USING (true) WITH CHECK (true);
      END IF;
    END $$;
    
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'artworks' AND policyname = 'Allow all artworks') THEN
        CREATE POLICY "Allow all artworks" ON artworks FOR ALL USING (true) WITH CHECK (true);
      END IF;
    END $$;
  `;

  await client.query(sql);
  console.log("Tables and policies created successfully!");
  await client.end();
}

run().catch(err => {
  console.error("Error:", err.message);
  process.exit(1);
});
