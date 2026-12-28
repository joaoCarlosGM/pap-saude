-- Owner-only upgrade of the isolated store. Keep all prior generations.
BEGIN;
SET LOCAL search_path = h47_showcase, pg_catalog;
DO $guard$ BEGIN
 IF current_database() <> 'pap_h47_showcase' OR current_user='pap_h47_runtime'
 OR (SELECT version FROM h47_showcase.contract) IS DISTINCT FROM 1 THEN
 RAISE EXCEPTION 'wrong synthetic store'; END IF;
END $guard$;
DO $$ BEGIN CREATE TYPE "ConsciousnessState" AS ENUM ('ALERT', 'VOICE', 'PAIN', 'UNRESPONSIVE'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "PregnancyStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'INTERRUPTED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "EncounterStatus" AS ENUM ('DRAFT', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "EdemaGrade" AS ENUM ('NONE', 'ONE_PLUS', 'TWO_PLUS', 'THREE_PLUS', 'FOUR_PLUS'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "ProteinuriaResult" AS ENUM ('NOT_PERFORMED', 'NEGATIVE', 'TRACE', 'ONE_PLUS', 'TWO_PLUS', 'THREE_PLUS', 'FOUR_PLUS'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE TABLE IF NOT EXISTS patients (
  "id" text NOT NULL,
  "cpf" text,
  "fullName" text NOT NULL,
  "birthDate" timestamp(3) without time zone NOT NULL,
  "phone" text,
  "address" text,
  "createdAt" timestamp(3) without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp(3) without time zone NOT NULL,
  "cns" text,
  "socialName" text,
  "email" text,
  "city" text,
  "state" text,
  "isActive" boolean NOT NULL DEFAULT true,
  PRIMARY KEY(id)
);
CREATE TABLE IF NOT EXISTS patient_organizations (
 id text PRIMARY KEY, "patientId" text NOT NULL REFERENCES patients(id),
 "organizationId" text NOT NULL, "medicalRecordNo" text, "isPrimary" boolean NOT NULL DEFAULT false,
 "linkedAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "unlinkedAt" timestamp(3),
 UNIQUE("patientId","organizationId"),UNIQUE("organizationId","medicalRecordNo")
);
CREATE TABLE IF NOT EXISTS pregnancies (
  "id" text NOT NULL,
  "patientId" text NOT NULL REFERENCES patients(id),
  "status" "PregnancyStatus" NOT NULL DEFAULT 'ACTIVE'::"PregnancyStatus",
  "lastMenstrualDate" timestamp(3) without time zone,
  "estimatedDueDate" timestamp(3) without time zone,
  "firstPrenatalAt" timestamp(3) without time zone,
  "gravida" integer,
  "parity" integer,
  "createdAt" timestamp(3) without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp(3) without time zone NOT NULL,
  "endedAt" timestamp(3) without time zone,
  "activeSlot" integer,
  PRIMARY KEY(id)
);
CREATE TABLE IF NOT EXISTS encounters (
  "id" text NOT NULL,
  "patientId" text NOT NULL REFERENCES patients(id),
  "pregnancyId" text REFERENCES pregnancies(id),
  "organizationId" text NOT NULL,
  "status" "EncounterStatus" NOT NULL DEFAULT 'DRAFT'::"EncounterStatus",
  "chiefComplaint" text,
  "occurredAt" timestamp(3) without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" timestamp(3) without time zone,
  "createdAt" timestamp(3) without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp(3) without time zone NOT NULL,
  "startedAt" timestamp(3) without time zone,
  "cancelledAt" timestamp(3) without time zone,
  "cancellationReason" text,
  PRIMARY KEY(id)
);
CREATE TABLE IF NOT EXISTS vital_signs (
  "id" text NOT NULL,
  "encounterId" text NOT NULL UNIQUE REFERENCES encounters(id),
  "systolicBp" integer NOT NULL,
  "diastolicBp" integer NOT NULL,
  "heartRate" integer NOT NULL,
  "respiratoryRate" integer NOT NULL,
  "temperature" numeric(4,1),
  "oxygenSaturation" integer,
  "consciousness" "ConsciousnessState" NOT NULL DEFAULT 'ALERT'::"ConsciousnessState",
  "urineOutputMl" integer,
  "proteinuria" "ProteinuriaResult" NOT NULL DEFAULT 'NOT_PERFORMED'::"ProteinuriaResult",
  "recordedAt" timestamp(3) without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" timestamp(3) without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp(3) without time zone NOT NULL,
  PRIMARY KEY(id)
);
CREATE TABLE IF NOT EXISTS obstetric_data (
  "id" text NOT NULL,
  "encounterId" text NOT NULL UNIQUE REFERENCES encounters(id),
  "uterineHeightCm" numeric(5,2),
  "fetalHeartRate" integer,
  "fetalMovement" boolean,
  "edema" "EdemaGrade",
  "bleeding" boolean,
  "weightKg" numeric(6,2),
  "complaints" text,
  "notes" text,
  "recordedAt" timestamp(3) without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" timestamp(3) without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp(3) without time zone NOT NULL,
  "recordVersion" integer NOT NULL DEFAULT 2,
  "source" text NOT NULL DEFAULT 'CLINICAL'::text,
  "movementDetail" text,
  "bleedingDetail" text,
  "edemaObservation" text,
  "originalMovement" text,
  "originalBleeding" text,
  "originalEdema" text,
  CONSTRAINT "observation_version" CHECK (
    ("recordVersion" = 1 AND "source" = 'LEGACY') OR
    ("recordVersion" = 2 AND "source" IN ('CLINICAL','SYNTHETIC'))),
  CONSTRAINT "movement_detail" CHECK ("movementDetail" IN ('presente','reduzida','ausente','nao_avaliado') AND "fetalMovement" IS NULL OR "movementDetail" IS NULL),
  CONSTRAINT "bleeding_detail" CHECK ("bleedingDetail" IN ('ausente','leve','moderado','intenso','nao_avaliado') AND "bleeding" IS NULL OR "bleedingDetail" IS NULL),
  CONSTRAINT "edema_observation" CHECK ("edemaObservation" IS NULL OR
    ("edemaObservation"='nao_avaliado' AND "edema" IS NULL) OR
    ("edemaObservation"='avaliado' AND "edema" IS NOT NULL)),
  PRIMARY KEY(id)
);
CREATE TABLE IF NOT EXISTS encounter_links (
 id text PRIMARY KEY REFERENCES encounters(id),
 external_id text NOT NULL, patient_ref text NOT NULL, ordinal integer NOT NULL,
 actor text NOT NULL DEFAULT current_setting('pap.r03_actor'),
 observed_at text NOT NULL, consultation integer NOT NULL,
 raw_systolic text NOT NULL, raw_diastolic text NOT NULL, raw_hr text NOT NULL, raw_rr text NOT NULL,
 raw_temperature text NOT NULL, raw_o2 text NOT NULL, raw_urine text NOT NULL,
 raw_protein text NOT NULL, raw_height text NOT NULL, raw_fhr text NOT NULL, raw_weight text NOT NULL,
 raw_dum text NOT NULL, first_visit boolean,
 supplement jsonb NOT NULL,
 CHECK (actor ~ '^[0-9a-f]{64}$')
);
CREATE TABLE IF NOT EXISTS encounter_notes (
 id text PRIMARY KEY, encounter_id text NOT NULL REFERENCES encounters(id),
 ordinal integer NOT NULL, author text NOT NULL, at_text text NOT NULL,
 subjective text NOT NULL, objective text NOT NULL, assessment text NOT NULL, plan text NOT NULL,
 UNIQUE(encounter_id,ordinal)
);
ALTER TABLE encounter_notes ADD COLUMN IF NOT EXISTS category text;
ALTER TABLE encounter_links ADD COLUMN IF NOT EXISTS raw_name text,
 ADD COLUMN IF NOT EXISTS raw_cpf text,
 ADD COLUMN IF NOT EXISTS raw_complaint text,
 ADD COLUMN IF NOT EXISTS raw_notes text,
 ADD COLUMN IF NOT EXISTS protocol_id text,
 ADD COLUMN IF NOT EXISTS protocol_version text,
 ADD COLUMN IF NOT EXISTS policy_status text CHECK(policy_status IN ('INCOMPLETE','POLICY_UNRESOLVED'));
CREATE UNIQUE INDEX IF NOT EXISTS active_patient ON pregnancies ("patientId","activeSlot");
-- No runtime UPDATE or DELETE. New generations have independent keys.
DO $policy$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['patients','patient_organizations','pregnancies','encounters','vital_signs','obstetric_data','encounter_links','encounter_notes'] LOOP
  EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS scope text NOT NULL DEFAULT current_setting(''pap.h47_scope'',true), ADD COLUMN IF NOT EXISTS generation uuid NOT NULL DEFAULT current_setting(''pap.generation'',true)::uuid',t);
  EXECUTE format('CREATE UNIQUE INDEX IF NOT EXISTS %I ON %I(scope,generation,id)',t||'_scope',t);
  EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON %I FROM PUBLIC, pap_h47_runtime',t);
  EXECUTE format('GRANT SELECT, INSERT ON %I TO pap_h47_runtime',t);
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='h47_showcase' AND tablename=t AND policyname='clinical_scope') THEN
   EXECUTE format('CREATE POLICY clinical_scope ON %I TO pap_h47_runtime USING
    (scope=current_setting(''pap.h47_scope'',true)
     AND generation::text=current_setting(''pap.generation'',true))',t);
  END IF;
 END LOOP;
END $policy$;
CREATE UNIQUE INDEX IF NOT EXISTS scope_cpf ON patients(scope,generation,cpf);
CREATE UNIQUE INDEX IF NOT EXISTS scope_external ON encounter_links(scope,generation,external_id);
-- Composite references prevent cross-scope links even if a foreign ID is known.
DO $refs$ DECLARE child text; parent_table text; col text; BEGIN
 FOR child,col,parent_table IN SELECT * FROM (VALUES
  ('patient_organizations','patientId','patients'),('pregnancies','patientId','patients'),('encounters','patientId','patients'),
  ('encounters','pregnancyId','pregnancies'),('vital_signs','encounterId','encounters'),
  ('obstetric_data','encounterId','encounters'),('encounter_links','id','encounters'),
  ('encounter_notes','encounter_id','encounters')) AS refs(c,k,p) LOOP
  BEGIN
   EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY(scope,generation,%I) REFERENCES %I(scope,generation,id)',child,child||'_'||col||'_scoped',col,parent_table);
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
 END LOOP;
END $refs$;
COMMIT;
