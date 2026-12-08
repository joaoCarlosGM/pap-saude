-- Run once, as the owner of the isolated pap_h47_showcase database.
-- Provision pap_h47_runtime separately without ownership, memberships or elevated privileges.
BEGIN;
DO $$
BEGIN
  IF current_database() <> 'pap_h47_showcase' OR current_user = 'pap_h47_runtime' THEN
    RAISE EXCEPTION 'H47_REQUIRES_ISOLATED_OWNER';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_roles WHERE rolname = 'pap_h47_runtime'
      AND rolcanlogin AND NOT (rolsuper OR rolcreaterole OR rolcreatedb OR rolbypassrls OR rolreplication)
      AND NOT EXISTS (SELECT FROM pg_auth_members WHERE member = pg_roles.oid)
  ) THEN
    RAISE EXCEPTION 'H47_REQUIRES_RESTRICTED_RUNTIME';
  END IF;
END $$;

CREATE SCHEMA h47_showcase;
REVOKE ALL ON SCHEMA h47_showcase FROM PUBLIC;
CREATE TABLE h47_showcase.contract (
  version smallint PRIMARY KEY CHECK (version = 1)
);
INSERT INTO h47_showcase.contract VALUES (1);

CREATE TABLE h47_showcase.workspaces (
  scope text PRIMARY KEY CHECK (scope ~ '^[a-f0-9]{64}$'),
  generation uuid NOT NULL,
  revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
  state jsonb NOT NULL CHECK (jsonb_typeof(state) = 'object'),
  events jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(events) = 'array'),
  cards jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(cards) = 'array'),
  operations jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(operations) = 'object')
);
ALTER TABLE h47_showcase.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE h47_showcase.workspaces FORCE ROW LEVEL SECURITY;
CREATE POLICY actor_workspace ON h47_showcase.workspaces
  FOR ALL TO pap_h47_runtime
  USING (scope = current_setting('pap.h47_scope', true))
  WITH CHECK (scope = current_setting('pap.h47_scope', true));
GRANT CONNECT ON DATABASE pap_h47_showcase TO pap_h47_runtime;
GRANT USAGE ON SCHEMA h47_showcase TO pap_h47_runtime;
GRANT SELECT ON h47_showcase.contract TO pap_h47_runtime;
GRANT SELECT, INSERT, UPDATE ON h47_showcase.workspaces TO pap_h47_runtime;
CREATE TABLE h47_showcase.documents (
  scope text NOT NULL REFERENCES h47_showcase.workspaces(scope),
  generation uuid NOT NULL,
  id uuid NOT NULL,
  patient_id text NOT NULL,
  group_id uuid NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  name text NOT NULL,
  category text NOT NULL CHECK (category IN ('EXAME_DEMONSTRATIVO','REFERENCIA_EDUCATIVA','OUTRO_SINTETICO')),
  data bytea NOT NULL CHECK (octet_length(data) BETWEEN 40 AND 5242880),
  sha256 text NOT NULL CHECK (sha256 ~ '^[a-f0-9]{64}$'),
  pages integer NOT NULL CHECK (pages BETWEEN 1 AND 50),
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (scope, generation, id),
  UNIQUE (scope, generation, group_id, version)
);
ALTER TABLE h47_showcase.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE h47_showcase.documents FORCE ROW LEVEL SECURITY;
CREATE POLICY actor_documents ON h47_showcase.documents
  FOR ALL TO pap_h47_runtime
  USING (scope = current_setting('pap.h47_scope', true))
  WITH CHECK (scope = current_setting('pap.h47_scope', true));
GRANT SELECT, INSERT, UPDATE(archived) ON h47_showcase.documents TO pap_h47_runtime;
COMMIT;
