-- Replace the home field-note availability with the owner's chosen invitation.
-- Guard the previous value so a concurrent CMS edit is never overwritten.
BEGIN;
DO $hero_invitation$
DECLARE changed integer;
BEGIN
  UPDATE portfolio.hero
  SET availability = 'Let’s build something meaningful'
  WHERE id = 'c53a7027-2c78-4877-a8c9-4b15c122b2c0'
    AND github_username = 'goyal1510'
    AND availability = 'Available in 30 days';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN
    RAISE EXCEPTION 'Hero availability changed or record missing';
  END IF;
END;
$hero_invitation$;
COMMIT;
