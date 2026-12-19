-- Apply once as the migration owner. Configure the login password separately.
CREATE ROLE saathi_runtime LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 5;
GRANT saathi_app TO saathi_runtime;
GRANT USAGE ON SCHEMA saathi TO saathi_runtime;
GRANT SELECT ON saathi.regions, saathi.knowledge_chunks TO saathi_runtime;
GRANT SELECT, INSERT ON saathi.broadcasts TO saathi_runtime;
GRANT SELECT, INSERT, UPDATE (expires) ON saathi.app_sessions TO saathi_runtime;
ALTER ROLE saathi_runtime SET statement_timeout = '10s';
ALTER ROLE saathi_runtime SET search_path TO saathi, pg_catalog;
