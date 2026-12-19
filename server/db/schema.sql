CREATE SCHEMA saathi;
REVOKE ALL ON SCHEMA saathi FROM PUBLIC;
SET LOCAL search_path TO saathi, pg_catalog;

CREATE TABLE regions (code TEXT PRIMARY KEY, name TEXT NOT NULL, terrain TEXT NOT NULL CHECK (terrain IN ('hill_forest','island','desert')), default_language TEXT NOT NULL, hazards TEXT[] NOT NULL DEFAULT '{}');
 
CREATE TABLE households (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region_code TEXT REFERENCES regions(code), terrain TEXT NOT NULL, language TEXT NOT NULL DEFAULT 'hi',
  connectivity TEXT NOT NULL DEFAULT 'patchy', consent_sync BOOLEAN NOT NULL DEFAULT false, consent_mitra_share BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now());
 
CREATE TABLE members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  nickname TEXT, age_group TEXT NOT NULL, grade INT CHECK (grade BETWEEN 1 AND 12), stream TEXT, role TEXT NOT NULL DEFAULT 'member', accessibility_need TEXT);
 
CREATE TABLE staff_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('teacher','mitra','admin')),
  school_id INT, region_code TEXT REFERENCES regions(code), password_hash TEXT NOT NULL, active BOOLEAN NOT NULL DEFAULT true);
 
CREATE TABLE knowledge_chunks (
  id BIGSERIAL PRIMARY KEY, domain TEXT NOT NULL, terrains TEXT[], region_code TEXT, title TEXT NOT NULL, body TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en', source_name TEXT NOT NULL, source_url TEXT NOT NULL, last_verified DATE NOT NULL,
  tsv tsvector GENERATED ALWAYS AS (to_tsvector('simple', title || ' ' || body)) STORED);
 
-- Pathshala
CREATE TABLE subjects (id SERIAL PRIMARY KEY, grade INT NOT NULL CHECK (grade BETWEEN 1 AND 12), stream TEXT, name TEXT NOT NULL, language TEXT NOT NULL DEFAULT 'en');
CREATE TABLE chapters (id SERIAL PRIMARY KEY, subject_id INT NOT NULL REFERENCES subjects(id), position INT NOT NULL, title TEXT NOT NULL, terrains TEXT[]);
CREATE TABLE lessons (
  id SERIAL PRIMARY KEY, chapter_id INT NOT NULL REFERENCES chapters(id), concept_id TEXT NOT NULL, title TEXT NOT NULL,
  cards JSONB NOT NULL, recap TEXT NOT NULL, audio_script TEXT NOT NULL, est_minutes INT NOT NULL DEFAULT 10,
  ai_generated BOOLEAN NOT NULL DEFAULT false, teacher_reviewed BOOLEAN NOT NULL DEFAULT false, size_bytes INT);
CREATE TABLE questions (
  id SERIAL PRIMARY KEY, lesson_id INT NOT NULL REFERENCES lessons(id), concept_id TEXT NOT NULL,
  qtype TEXT NOT NULL CHECK (qtype IN ('mcq','fill','match','order')), stem TEXT NOT NULL, options JSONB, answer JSONB NOT NULL,
  hint1 TEXT, hint2 TEXT, hint3 TEXT, explanation TEXT NOT NULL, difficulty INT NOT NULL DEFAULT 1);
CREATE TABLE mastery (member_id UUID REFERENCES members(id) ON DELETE CASCADE, concept_id TEXT, level INT NOT NULL DEFAULT 0 CHECK (level BETWEEN 0 AND 3), next_review_at TIMESTAMPTZ, attempts INT NOT NULL DEFAULT 0, PRIMARY KEY (member_id, concept_id));
CREATE TABLE learning_events (id BIGSERIAL PRIMARY KEY, member_id UUID REFERENCES members(id) ON DELETE CASCADE, lesson_id INT, minutes NUMERIC, score NUMERIC, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE schools (
  id SERIAL PRIMARY KEY, region_code TEXT NOT NULL REFERENCES regions(code), name TEXT NOT NULL, school_type TEXT NOT NULL, medium TEXT,
  grades_from INT, grades_to INT, facilities TEXT[] NOT NULL DEFAULT '{}', contact TEXT, travel_mode TEXT, travel_minutes INT, accessible BOOLEAN NOT NULL DEFAULT false);
CREATE TABLE classes (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), school_id INT NOT NULL REFERENCES schools(id), teacher_id UUID NOT NULL REFERENCES staff_users(id), name TEXT NOT NULL, grade INT NOT NULL, join_code TEXT UNIQUE NOT NULL);
CREATE TABLE class_members (class_id UUID REFERENCES classes(id) ON DELETE CASCADE, member_id UUID REFERENCES members(id) ON DELETE CASCADE, PRIMARY KEY (class_id, member_id));
CREATE TABLE assignments (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE, lesson_id INT, title TEXT NOT NULL, due_on DATE, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE attendance (id BIGSERIAL PRIMARY KEY, class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE, member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE, day DATE NOT NULL, status TEXT NOT NULL CHECK (status IN ('present','absent','late','excused')), reason TEXT, UNIQUE (class_id, member_id, day));
 
-- Krishi Map
CREATE TABLE plots (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE, name TEXT NOT NULL, polygon JSONB NOT NULL, area_ha NUMERIC, crop TEXT, sowing_date DATE, irrigation TEXT, soil_note TEXT);
CREATE TABLE crop_calendars (id SERIAL PRIMARY KEY, crop TEXT NOT NULL, terrains TEXT[], stages JSONB NOT NULL, source_name TEXT NOT NULL, source_url TEXT NOT NULL);
CREATE TABLE farm_diary (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE, plot_id UUID REFERENCES plots(id) ON DELETE SET NULL, entry_type TEXT NOT NULL, amount NUMERIC, note TEXT, entry_date DATE NOT NULL DEFAULT current_date);
CREATE TABLE market_prices (id SERIAL PRIMARY KEY, region_code TEXT NOT NULL REFERENCES regions(code), market_name TEXT NOT NULL, commodity TEXT NOT NULL, price_per_unit NUMERIC NOT NULL, unit TEXT NOT NULL, updated_on DATE NOT NULL, source TEXT NOT NULL);
 
-- Swasthya Setu
CREATE TABLE facilities (
  id SERIAL PRIMARY KEY, region_code TEXT NOT NULL REFERENCES regions(code), ftype TEXT NOT NULL CHECK (ftype IN ('subcentre','phc','chc','district_hospital','clinic','mobile_unit','shelter','office','helpline','agri_office','vet')),
  name TEXT NOT NULL, specialties TEXT[] NOT NULL DEFAULT '{}', contact TEXT, hours TEXT, access_note TEXT, accessible BOOLEAN NOT NULL DEFAULT false, travel_mode TEXT, travel_minutes INT, lat DOUBLE PRECISION, lng DOUBLE PRECISION, capacity INT);
CREATE TABLE appointment_requests (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE, facility_id INT REFERENCES facilities(id), specialty TEXT NOT NULL, slot_pref TEXT, contact_method TEXT NOT NULL, reason_short TEXT, status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sent','confirmed','closed')), created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE schemes (id SERIAL PRIMARY KEY, name TEXT NOT NULL, domain TEXT NOT NULL, terrains TEXT[], rules JSONB NOT NULL, documents_needed TEXT[] NOT NULL DEFAULT '{}', apply_at TEXT NOT NULL, source_url TEXT NOT NULL);
 
-- Gati
CREATE TABLE transport_stops (id SERIAL PRIMARY KEY, region_code TEXT NOT NULL REFERENCES regions(code), name TEXT NOT NULL, kind TEXT NOT NULL, lat DOUBLE PRECISION, lng DOUBLE PRECISION, accessible BOOLEAN NOT NULL DEFAULT false);
CREATE TABLE transport_routes (id SERIAL PRIMARY KEY, region_code TEXT NOT NULL REFERENCES regions(code), mode TEXT NOT NULL, name TEXT NOT NULL, operator_contact TEXT, fare NUMERIC, accessible_vehicle BOOLEAN NOT NULL DEFAULT false, stop_ids INT[] NOT NULL, hazard_tags TEXT[] NOT NULL DEFAULT '{}');
CREATE TABLE departures (id SERIAL PRIMARY KEY, route_id INT NOT NULL REFERENCES transport_routes(id), from_stop INT NOT NULL REFERENCES transport_stops(id), depart_time TIME NOT NULL, days SMALLINT[] NOT NULL, duration_min INT NOT NULL);
CREATE TABLE status_reports (id BIGSERIAL PRIMARY KEY, departure_id INT NOT NULL REFERENCES departures(id), status TEXT NOT NULL CHECK (status IN ('departed','delayed','cancelled','arrived')), reporter_trust NUMERIC NOT NULL DEFAULT 0.5, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
 
-- Sachet
CREATE TABLE alerts (
  id SERIAL PRIMARY KEY, region_code TEXT NOT NULL REFERENCES regions(code), hazard TEXT NOT NULL, event TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('minor','moderate','severe','extreme')), urgency TEXT NOT NULL, certainty TEXT NOT NULL,
  area_desc TEXT NOT NULL, polygon JSONB, effective TIMESTAMPTZ NOT NULL DEFAULT now(), expires TIMESTAMPTZ, instruction TEXT NOT NULL, source TEXT NOT NULL, verified BOOLEAN NOT NULL DEFAULT true);
CREATE TABLE safety_plans (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE, hazard TEXT NOT NULL, plan JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE safety_checkins (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE, alert_id INT REFERENCES alerts(id), status TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE ground_reports (id BIGSERIAL PRIMARY KEY, staff_id UUID NOT NULL REFERENCES staff_users(id), region_code TEXT NOT NULL, hazard TEXT NOT NULL, note TEXT NOT NULL, verified BOOLEAN NOT NULL DEFAULT false, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
 
-- Seva Kendra
CREATE TABLE civic_services (id SERIAL PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, terrains TEXT[], questions JSONB NOT NULL, rules JSONB NOT NULL, documents JSONB NOT NULL, office_role TEXT NOT NULL, fee TEXT, typical_days INT, steps JSONB NOT NULL, source_url TEXT NOT NULL);
CREATE TABLE tracked_applications (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE, service_id INT REFERENCES civic_services(id), reference_no TEXT, applied_on DATE, status_note TEXT);
CREATE TABLE grievances (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE, topic TEXT NOT NULL, body TEXT NOT NULL, level TEXT NOT NULL DEFAULT 'panchayat', status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','confirmed','filed','escalated','resolved')), created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE notices (id SERIAL PRIMARY KEY, region_code TEXT NOT NULL REFERENCES regions(code), title TEXT NOT NULL, body TEXT NOT NULL, publish_on DATE NOT NULL DEFAULT current_date);
 
-- Cross-cutting
CREATE TABLE escalations (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE, module TEXT NOT NULL, topic TEXT NOT NULL, urgency TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE feedback (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE, module TEXT NOT NULL, action_taken BOOLEAN, problem_solved TEXT CHECK (problem_solved IN ('yes','partly','no')), created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE impact_events (id BIGSERIAL PRIMARY KEY, region_code TEXT, terrain TEXT, module TEXT NOT NULL, event TEXT NOT NULL, offline BOOLEAN NOT NULL DEFAULT false, seconds_to_answer INT, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE sync_events (household_id uuid REFERENCES households(id) ON DELETE CASCADE, item_key TEXT, body TEXT NOT NULL, PRIMARY KEY(household_id,item_key));
CREATE TABLE app_sessions (token TEXT PRIMARY KEY, household_id uuid REFERENCES households(id) ON DELETE CASCADE, expires bigint NOT NULL);
CREATE INDEX kb_search ON knowledge_chunks USING GIN(tsv);
CREATE INDEX ON households(region_code);
CREATE INDEX ON members(household_id);
CREATE INDEX ON staff_users(region_code);
CREATE INDEX ON chapters(subject_id);
CREATE INDEX ON lessons(chapter_id);
CREATE INDEX ON questions(lesson_id);
CREATE INDEX ON mastery(member_id);
CREATE INDEX ON learning_events(member_id);
CREATE INDEX ON schools(region_code);
CREATE INDEX ON classes(school_id);
CREATE INDEX ON classes(teacher_id);
CREATE INDEX ON class_members(class_id);
CREATE INDEX ON class_members(member_id);
CREATE INDEX ON assignments(class_id);
CREATE INDEX ON attendance(class_id);
CREATE INDEX ON attendance(member_id);
CREATE INDEX ON plots(household_id);
CREATE INDEX ON farm_diary(household_id);
CREATE INDEX ON farm_diary(plot_id);
CREATE INDEX ON market_prices(region_code);
CREATE INDEX ON facilities(region_code);
CREATE INDEX ON appointment_requests(household_id);
CREATE INDEX ON appointment_requests(facility_id);
CREATE INDEX ON transport_stops(region_code);
CREATE INDEX ON transport_routes(region_code);
CREATE INDEX ON departures(route_id);
CREATE INDEX ON departures(from_stop);
CREATE INDEX ON status_reports(departure_id);
CREATE INDEX ON alerts(region_code);
CREATE INDEX ON safety_plans(household_id);
CREATE INDEX ON safety_checkins(household_id);
CREATE INDEX ON safety_checkins(alert_id);
CREATE INDEX ON ground_reports(staff_id);
CREATE INDEX ON tracked_applications(household_id);
CREATE INDEX ON tracked_applications(service_id);
CREATE INDEX ON grievances(household_id);
CREATE INDEX ON notices(region_code);
CREATE INDEX ON escalations(household_id);
CREATE INDEX ON feedback(household_id);
CREATE INDEX ON sync_events(household_id);
CREATE INDEX ON app_sessions(household_id);
CREATE TABLE broadcasts (id TEXT PRIMARY KEY,body TEXT NOT NULL);
