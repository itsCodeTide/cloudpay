-- Run after supabase/schema.sql on an existing project when moving profile identity to Clerk.
-- Existing rows keep their UUIDs; new Clerk users receive deterministic UUIDs shared with Spring.
DO $$
DECLARE constraint_name text;
BEGIN
    FOR constraint_name IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public.users'::regclass
          AND confrelid = 'auth.users'::regclass
          AND contype = 'f'
    LOOP
        EXECUTE format('ALTER TABLE public.users DROP CONSTRAINT %I', constraint_name);
    END LOOP;
END;
$$;
