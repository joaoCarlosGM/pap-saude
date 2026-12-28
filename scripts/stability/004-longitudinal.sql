BEGIN;
SET LOCAL search_path=h47_showcase,pg_catalog;
DO $$ BEGIN
 IF current_database()<>'pap_h47_showcase' OR current_user='pap_h47_runtime'
 OR (SELECT version FROM h47_showcase.contract) IS DISTINCT FROM 1 THEN
 RAISE EXCEPTION 'wrong synthetic store'; END IF;
END $$;

-- Fixed column contracts. JSON is used only as a wire format.
DO $$ BEGIN
 CREATE TYPE lab_component AS (name text,value text,unit text,reference text);
 CREATE TYPE appointment_slot AS (date text,time text);
 CREATE TYPE allergy_entry AS (agent text,reaction text,notes text);
 CREATE TYPE medication_entry AS (name text,dose text,frequency text,route text);
 CREATE TYPE pregnancy_dating AS (source text,date text,weeks text,days text,exam text,evidence text,origin text);
 CREATE TYPE lab_protein AS (value text,unit text,date text,method text);
 CREATE TYPE edema_origin AS (author text,"recordedAt" text,source text);
 CREATE TYPE visit_professional AS (id text,nome text,cargo text);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS chart_versions (
 id uuid NOT NULL, "entityId" uuid NOT NULL,"patientId" text NOT NULL,version int NOT NULL CHECK(version>0),
 actions text[] NOT NULL, fields text[] NOT NULL,"occurrencePrecision" text NOT NULL,
 "occurredAt" text NOT NULL,"recordedAt" text NOT NULL,actor text NOT NULL,source text NOT NULL,reason text,
 kind text NOT NULL CHECK(kind IN ('agenda','pedido','resultado','vacina','contato','identidade','medicacao','alergia','comorbidade','historico')),
 name text,date text,time text, requester text,status text,priority text,notes text,"encounterId" text,
 "requestId" text,"collectedAt" text,laboratory text,method text,components lab_component[],interpretation text,
 "documentId" text,dose text,"scheduledDate" text,batch text,manufacturer text,unit text,route text,site text,
 phone text,"alternatePhone" text,email text,street text,number text,complement text,district text,city text,state text,zip text,
 cpf text,"birthDate" text,cns text,dum text,"doseUnit" text,frequency text,start text,"end" text,
 reaction text,severity text,confirmation text,"reviewedAt" text,allergy text,condition text,
 "appointmentKind" text, slot appointment_slot, professional text,"vaccineId" text, data_source text,
 ordinal integer NOT NULL,
 CHECK(kind<>'agenda' OR ("appointmentKind" IS NOT NULL AND status IS NOT NULL AND professional IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS professional_profiles (
 revision integer NOT NULL, initials text NOT NULL,name text NOT NULL,profession text NOT NULL,
 municipality text NOT NULL,uf text NOT NULL,unit text NOT NULL,email text NOT NULL,
 "professionalRegistration" text NOT NULL,phone text NOT NULL
);
CREATE TABLE IF NOT EXISTS encounter_extensions (
 id text NOT NULL,professional visit_professional NOT NULL,age text,
 dating pregnancy_dating,"dumUnknown" boolean,"allergyStatus" text,allergies allergy_entry[],
 medications medication_entry[],"comorbidityStatus" text,conditions text[],pregnancies text,deliveries text,
 cesareans text,"pregnancyLosses" text,referral text,outcome text,"referralChoice" text,"referralDetails" text,
 "outcomeChoice" text,"outcomeDetails" text,"oxygenMode" text,"oxygenFlow" text,"proteinuriaMethod" text,
 "proteinuriaLab" lab_protein,"edemaLocations" text[],"edemaOtherLocation" text,"edemaProvenance" edema_origin
);
DO $$ BEGIN
 CREATE TYPE patient_pregnancy AS (anchor text,source text,reference text,"gestationalAge" text,trimester text,dum text,dpp text);
 CREATE TYPE score_summary AS (value numeric,classification text,date text);
 CREATE TYPE trend_point AS (label text,value numeric);
 CREATE TYPE obstetric_history AS (pregnancies integer,deliveries integer,abortions integer,cesareans integer);
 CREATE TYPE timeline_entry AS (id text,type text,title text,subtitle text,professional text,date text);
 CREATE TYPE patient_exam AS (id text,name text,date text,status text,summary text);
 CREATE TYPE patient_vaccine AS (id text,name text,date text,dose text,status text);
 CREATE TYPE patient_medication AS (id text,name text,dose text,frequency text,route text);
 CREATE TYPE patient_document AS (id text,title text,description text,type text);
 CREATE TYPE previous_note AS (id text,date text,professional text,text text);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE TABLE IF NOT EXISTS patient_versions (
 id text NOT NULL,"patientKey" text NOT NULL,revision integer NOT NULL,
 "agendaIdentity" text,"scenarioReference" text,initials text NOT NULL,sus text,idade integer,telefone text,endereco text,
 pregnancy patient_pregnancy NOT NULL,"historyStatus" text,allergies text[],comorbidities text[],
 consultations int,alerts int,"latestScore" score_summary,"meowsTrend" trend_point[],"systolicTrend" trend_point[],
 "obstetricHistory" obstetric_history,timeline timeline_entry[],exams patient_exam[],vaccines patient_vaccine[],
 medications patient_medication[],documents patient_document[],"previousNotes" previous_note[]
);
DO $$ DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['chart_versions','professional_profiles','encounter_extensions','patient_versions'] LOOP
  EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS scope text NOT NULL DEFAULT current_setting(''pap.h47_scope'',true),
   ADD COLUMN IF NOT EXISTS generation uuid NOT NULL DEFAULT current_setting(''pap.generation'',true)::uuid,
   ADD COLUMN IF NOT EXISTS operator_hash text NOT NULL DEFAULT current_setting(''pap.r03_actor'',true)',t);
  EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON %I FROM PUBLIC,pap_h47_runtime',t);
  EXECUTE format('GRANT SELECT,INSERT ON %I TO pap_h47_runtime',t);
  IF NOT EXISTS(SELECT FROM pg_policies WHERE schemaname='h47_showcase' AND tablename=t AND policyname='workspace_access') THEN
   EXECUTE format('CREATE POLICY workspace_access ON %I TO pap_h47_runtime USING
    (scope=current_setting(''pap.h47_scope'',true) AND generation::text=current_setting(''pap.generation'',true) %s)
    WITH CHECK(scope=current_setting(''pap.h47_scope'',true) AND generation::text=current_setting(''pap.generation'',true)
      AND operator_hash=current_setting(''pap.r03_actor'',true))',t,
      CASE WHEN t='professional_profiles' THEN 'AND operator_hash=current_setting(''pap.r03_actor'',true)' ELSE '' END);
  END IF;
 END LOOP;
 IF NOT EXISTS(SELECT FROM pg_constraint WHERE conrelid='patient_versions'::regclass AND conname='patient_parent') THEN
  ALTER TABLE patient_versions ADD CONSTRAINT patient_parent FOREIGN KEY(scope,generation,"patientKey") REFERENCES patients(scope,generation,id);
 END IF;
 IF NOT EXISTS(SELECT FROM pg_constraint WHERE conrelid='encounter_extensions'::regclass AND conname='extension_parent') THEN
  ALTER TABLE encounter_extensions ADD CONSTRAINT extension_parent FOREIGN KEY(scope,generation,id) REFERENCES encounter_links(scope,generation,id);
 END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS patient_version ON patient_versions(scope,generation,"patientKey",revision);
CREATE UNIQUE INDEX IF NOT EXISTS chart_operation ON chart_versions(scope,generation,id);
CREATE UNIQUE INDEX IF NOT EXISTS chart_version ON chart_versions(scope,generation,"entityId",version);
CREATE UNIQUE INDEX IF NOT EXISTS profile_revision ON professional_profiles(scope,generation,operator_hash,revision);
CREATE UNIQUE INDEX IF NOT EXISTS extension_visit ON encounter_extensions(scope,generation,id);
-- Historical snapshots are immutable. New SOAP notes can target a validated
-- snapshot ID or a current relational encounter, never both.
ALTER TABLE encounter_notes ADD COLUMN IF NOT EXISTS historical_id text;
DO $$ BEGIN
 IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid='encounter_notes'::regclass AND conname='one_visit') THEN
  ALTER TABLE encounter_notes ADD CONSTRAINT one_visit CHECK(num_nonnulls(encounter_id,historical_id)=1);
  ALTER TABLE encounter_notes ALTER COLUMN encounter_id DROP NOT NULL;
 END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS historical_note_revision ON encounter_notes(scope,generation,historical_id,ordinal);
CREATE OR REPLACE FUNCTION h47_showcase.validate_note_target() RETURNS trigger LANGUAGE plpgsql
SET search_path=pg_catalog,h47_showcase AS $$
BEGIN
 IF NEW.historical_id IS NOT NULL AND NOT EXISTS (
  SELECT FROM h47_showcase.workspaces w, LATERAL jsonb_array_elements(w.state->'encounters') AS e
  WHERE w.scope=NEW.scope AND w.generation=NEW.generation AND e->>'id'=NEW.historical_id
    AND jsonb_typeof(e->'registration')='object'
 ) THEN RAISE EXCEPTION 'missing historical encounter'; END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER note_target BEFORE INSERT ON encounter_notes
 FOR EACH ROW EXECUTE FUNCTION h47_showcase.validate_note_target();
COMMIT;
