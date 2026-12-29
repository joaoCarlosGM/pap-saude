BEGIN;
-- Existing rows retain their exact booleans and grades. NULL detail means no
-- recorded qualifier, including cases where a legacy default may have applied.
ALTER TABLE "obstetric_data"
  ALTER COLUMN "edema" DROP DEFAULT,
  ALTER COLUMN "edema" DROP NOT NULL,
  ADD COLUMN "recordVersion" integer NOT NULL DEFAULT 1,
  ADD COLUMN "source" text NOT NULL DEFAULT 'LEGACY',
  ADD COLUMN "movementDetail" text,
  ADD COLUMN "bleedingDetail" text,
  ADD COLUMN "edemaObservation" text,
  ADD COLUMN "originalMovement" text,
  ADD COLUMN "originalBleeding" text,
  ADD COLUMN "originalEdema" text;
ALTER TABLE "obstetric_data"
  ALTER COLUMN "recordVersion" SET DEFAULT 2,
  ALTER COLUMN "source" SET DEFAULT 'CLINICAL',
  ADD CONSTRAINT "observation_version" CHECK (
    ("recordVersion" = 1 AND "source" = 'LEGACY') OR
    ("recordVersion" = 2 AND "source" IN ('CLINICAL','SYNTHETIC'))),
  ADD CONSTRAINT "movement_detail" CHECK ("movementDetail" IN ('presente','reduzida','ausente','nao_avaliado') AND "fetalMovement" IS NULL OR "movementDetail" IS NULL),
  ADD CONSTRAINT "bleeding_detail" CHECK ("bleedingDetail" IN ('ausente','leve','moderado','intenso','nao_avaliado') AND "bleeding" IS NULL OR "bleedingDetail" IS NULL),
  ADD CONSTRAINT "edema_observation" CHECK ("edemaObservation" IS NULL OR
    ("edemaObservation"='nao_avaliado' AND "edema" IS NULL) OR
    ("edemaObservation"='avaliado' AND "edema" IS NOT NULL));
COMMIT;
