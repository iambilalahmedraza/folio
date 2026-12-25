/**
 * Idempotent, and run on first connection. The advisory lock stops two cold
 * starts from creating the same tables at once.
 */
export const SCHEMA_SQL = `
BEGIN;
SELECT pg_advisory_xact_lock(724001);

CREATE TABLE IF NOT EXISTS users (
  id    text PRIMARY KEY,
  name  text NOT NULL,
  email text NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS documents (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id   text NOT NULL REFERENCES users(id),
  title      text NOT NULL,
  content    jsonb NOT NULL,
  version    integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS documents_owner_idx ON documents(owner_id);

CREATE TABLE IF NOT EXISTS shares (
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id     text NOT NULL REFERENCES users(id),
  role        text NOT NULL CHECK (role IN ('viewer', 'editor')),
  PRIMARY KEY (document_id, user_id)
);
CREATE INDEX IF NOT EXISTS shares_user_idx ON shares(user_id);

INSERT INTO users (id, name, email) VALUES
  ('u_ava',   'Ava Chen',    'ava@example.com'),
  ('u_ben',   'Ben Okafor',  'ben@example.com'),
  ('u_chloe', 'Chloe Silva', 'chloe@example.com')
ON CONFLICT (id) DO NOTHING;
COMMIT;
`;
