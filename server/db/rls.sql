DO $$ DECLARE t TEXT; BEGIN
FOREACH t IN ARRAY ARRAY['members','plots','farm_diary','appointment_requests','safety_plans','safety_checkins','tracked_applications','grievances','escalations','feedback','sync_events'] LOOP
 EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE POLICY own_%I ON %I USING (household_id = (SELECT nullif(current_setting(''app.household_id'',true),'''')::uuid))', t,t);
END LOOP; END $$;
ALTER TABLE households ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_house ON households USING (id=(SELECT nullif(current_setting('app.household_id',true),'')::uuid));
ALTER TABLE mastery ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_mastery ON mastery USING(member_id IN (SELECT id FROM members));
ALTER TABLE learning_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_learning ON learning_events USING(member_id IN (SELECT id FROM members));
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
CREATE POLICY teacher ON classes USING(teacher_id=(SELECT nullif(current_setting('app.staff_id',true),'')::uuid));
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY read_attendance ON attendance FOR SELECT USING(class_id IN (SELECT id FROM classes) OR member_id IN (SELECT id FROM members));
CREATE POLICY add_attendance ON attendance FOR INSERT WITH CHECK(class_id IN (SELECT id FROM classes));
CREATE POLICY edit_attendance ON attendance FOR UPDATE USING(class_id IN (SELECT id FROM classes)) WITH CHECK(class_id IN (SELECT id FROM classes));
CREATE POLICY remove_attendance ON attendance FOR DELETE USING(class_id IN (SELECT id FROM classes));
ALTER TABLE class_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY teach_members ON class_members USING(class_id IN (SELECT id FROM classes));
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY teach_assign ON assignments USING(class_id IN (SELECT id FROM classes));
DO $$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='saathi_app') THEN CREATE ROLE saathi_app NOLOGIN NOSUPERUSER; END IF; END $$;
GRANT USAGE ON SCHEMA saathi TO saathi_app;
GRANT SELECT ON ALL TABLES IN SCHEMA saathi TO saathi_app;
REVOKE ALL ON staff_users,ground_reports,app_sessions FROM saathi_app;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA saathi TO saathi_app;
GRANT INSERT,UPDATE,DELETE ON households,members,plots,farm_diary,appointment_requests,safety_plans,safety_checkins,tracked_applications,grievances,escalations,feedback,mastery,learning_events,attendance,classes,assignments,class_members,sync_events TO saathi_app;
