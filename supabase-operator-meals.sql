-- Meals from MyFitnessPal (via Apple Health and Health Auto Export), kept beside
-- the day's totals so Head to head can publish them. Safe to run more than once.
alter table operator_daily_metrics add column if not exists meals jsonb;
