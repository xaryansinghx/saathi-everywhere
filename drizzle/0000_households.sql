CREATE TABLE households (id TEXT PRIMARY KEY, region_code TEXT, terrain TEXT, language TEXT, consent_sync INTEGER, consent_mitra_share INTEGER);
--> statement-breakpoint
CREATE TABLE app_sessions (token TEXT PRIMARY KEY,household_id TEXT REFERENCES households(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE sync_events (household_id TEXT REFERENCES households(id) ON DELETE CASCADE,item_key TEXT, body TEXT NOT NULL,PRIMARY KEY(household_id,item_key));
--> statement-breakpoint
CREATE TABLE broadcasts (id TEXT PRIMARY KEY, body TEXT NOT NULL);
