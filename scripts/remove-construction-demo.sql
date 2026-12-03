-- Removes the Construction demo company ("Mwamba Developments Ltd") and its demo users (@mwamba-demo.example).
-- Safe to run when the demo is only partly loaded, fully loaded, or absent. Touches nothing else. Run it as one block.
DO $$
DECLARE
  oid_  int;
  t     text;
  pass  int;
  left_ int;
  n     bigint;
BEGIN
  SELECT id INTO oid_ FROM organizations WHERE name = 'Mwamba Developments Ltd' ORDER BY id DESC LIMIT 1;
  IF oid_ IS NULL THEN
    RAISE NOTICE 'No demo company found. Nothing to remove.';
  ELSE
    -- Every Construction table that belongs to an organisation, repeated until no foreign key blocks a delete.
    FOR pass IN 1..30 LOOP
      left_ := 0;
      FOR t IN SELECT c.table_name FROM information_schema.columns c
                WHERE c.table_schema = 'public' AND c.table_name LIKE 'cw\_%' AND c.column_name = 'organization_id'
      LOOP
        BEGIN
          EXECUTE format('DELETE FROM public.%I WHERE organization_id = $1', t) USING oid_;
        EXCEPTION WHEN foreign_key_violation THEN
          left_ := left_ + 1;
        END;
      END LOOP;
      EXIT WHEN left_ = 0;
    END LOOP;
    IF left_ > 0 THEN
      RAISE EXCEPTION 'Some Construction rows are still referenced elsewhere; nothing was changed. Send this message to support.';
    END IF;
    DELETE FROM public.users WHERE organization_id = oid_ OR email LIKE '%@mwamba-demo.example';
    DELETE FROM public.organizations WHERE id = oid_;
    RAISE NOTICE 'Removed the demo company (id %) and its demo users.', oid_;
  END IF;
END
$$;
