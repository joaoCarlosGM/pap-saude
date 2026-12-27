-- Disposable synthetic stores only. Install as store owner before enabling the lab.
BEGIN;
DO $guard$ BEGIN
 IF current_database() <> 'pap_h47_showcase' OR current_user='pap_h47_runtime'
 OR (SELECT version FROM h47_showcase.contract) IS DISTINCT FROM 1
 THEN RAISE EXCEPTION 'wrong synthetic store'; END IF;
END $guard$;
CREATE TABLE IF NOT EXISTS h47_showcase.revision_log (
 scope text NOT NULL, generation uuid NOT NULL, revision integer NOT NULL,
 actor text NOT NULL CHECK(actor ~ '^[0-9a-f]{64}$'),
 recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(scope, revision)
);
REVOKE ALL ON h47_showcase.revision_log FROM PUBLIC, pap_h47_runtime;
CREATE OR REPLACE FUNCTION h47_showcase.record_revision() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $audit$
BEGIN
 IF NEW.scope IS DISTINCT FROM current_setting('pap.h47_scope',true)
 OR NEW.scope <> OLD.scope OR NEW.revision <> OLD.revision+1 THEN
 RAISE EXCEPTION 'invalid synthetic revision'; END IF;
 INSERT INTO h47_showcase.revision_log(scope,generation,revision,actor)
 VALUES(NEW.scope,NEW.generation,NEW.revision,current_setting('pap.r03_actor'));
 RETURN NEW;
END $audit$;
REVOKE ALL ON FUNCTION h47_showcase.record_revision() FROM PUBLIC;
CREATE OR REPLACE TRIGGER log_revision AFTER UPDATE ON h47_showcase.workspaces
 FOR EACH ROW EXECUTE FUNCTION h47_showcase.record_revision();
COMMIT;
