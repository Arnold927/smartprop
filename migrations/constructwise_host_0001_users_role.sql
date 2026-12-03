DO $$
DECLARE
  def  text;
  vals text;
BEGIN
  -- Some SmartProp databases restrict users.role with a CHECK constraint (add_caretaker_role.sql, add_contractor_role.sql);
  -- others have none. People who work only in Construction need the role 'construction_only', so add it to whatever the
  -- constraint already allows. The current list is read from the database itself, so it is right even where the constraint
  -- was edited by hand. Safe to run more than once.
  SELECT pg_get_constraintdef(c.oid) INTO def
    FROM pg_constraint c
   WHERE c.conname = 'users_role_check' AND c.conrelid = 'public.users'::regclass;

  IF def IS NULL OR def LIKE '%construction_only%' THEN
    RETURN;
  END IF;

  SELECT string_agg(DISTINCT quote_literal(m[1]), ', ') INTO vals
    FROM regexp_matches(def, '''([^'']+)''', 'g') AS m;

  IF vals IS NULL THEN
    RAISE EXCEPTION 'users_role_check has no role list I can read: %', def;
  END IF;

  ALTER TABLE public.users DROP CONSTRAINT users_role_check;
  EXECUTE format('ALTER TABLE public.users ADD CONSTRAINT users_role_check CHECK (role IN (%s, %L))', vals, 'construction_only');
END
$$;
