-- Local development fixtures only. Replaying preserves edits to existing rows.
begin;
set local time zone 'UTC';
insert into private.coaches (id, name, zone, is_demo) values
  ('00000000-0000-4000-8000-000000000001', 'Legend', 'America/New_York', true),
  ('00000000-0000-4000-8000-000000000004', 'Nova', 'America/Los_Angeles', true),
  ('00000000-0000-4000-8000-000000000005', 'Vortex', 'America/Chicago', true),
  ('00000000-0000-4000-8000-000000000006', 'Echo', 'Europe/Berlin', true),
  ('00000000-0000-4000-8000-000000000007', 'Kairo', 'Asia/Tokyo', true),
  ('00000000-0000-4000-8000-000000000008', 'Sagewood', 'Europe/London', true),
  ('00000000-0000-4000-8000-000000000002', 'Apex', 'Europe/Paris', true),
  ('00000000-0000-4000-8000-000000000003', 'Velocity', 'America/Denver', true)
on conflict (id) do nothing;

insert into private.listings (id, coach_id, published, display_order, game, rank,
  levels, specialties, approach, region_code, hourly_rate_minor, review_count, stars, next_at) values
  (1, '00000000-0000-4000-8000-000000000001', true, 0, 'Valorant', 'Radiant', array['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'], array['Aim training', 'Game sense'], 'Bring a recording of your last ranked match. We’ll look at your first duels, spot where your crosshair drifts, and build a warm-up around those misses.', 'NA', 2500, 124, 4.98, date_trunc('day', now()) + interval '44 hours'),
  (4, '00000000-0000-4000-8000-000000000004', true, 1, 'Valorant', 'Immortal', array['Silver', 'Gold', 'Platinum', 'Diamond', 'Ascendant'], array['Positioning', 'Aim training'], 'We’ll walk through your favorite map together. Practice clearing one angle at a time and finding cover before taking the next duel.', 'NA', 3000, 86, 4.95, date_trunc('day', now()) + interval '47 hours'),
  (5, '00000000-0000-4000-8000-000000000005', true, 2, 'Valorant', 'Radiant', array['Gold', 'Platinum', 'Diamond', 'Ascendant', 'Immortal', 'Radiant'], array['Game sense', 'Agent mastery'], 'Pause a replay at key decisions and predict the next rotation. We’ll build a playbook for your main agent on two maps.', 'NA', 4000, 212, 4.97, date_trunc('day', now()) + interval '66 hours'),
  (6, '00000000-0000-4000-8000-000000000006', true, 3, 'Valorant', 'Immortal', array['Iron', 'Bronze', 'Silver', 'Gold', 'Platinum'], array['Aim training', 'Agent mastery'], 'We’ll practice movement and crosshair placement in a custom lobby before applying those habits in a match.', 'EU', 2200, 42, 4.89, date_trunc('day', now()) + interval '39 hours'),
  (7, '00000000-0000-4000-8000-000000000007', true, 4, 'Valorant', 'Radiant', array['Platinum', 'Diamond', 'Ascendant', 'Immortal', 'Radiant'], array['Positioning', 'Game sense'], 'Review a defensive half with me and learn where to reposition after your first contact.', 'APAC', 3500, 0, null, null),
  (8, '00000000-0000-4000-8000-000000000008', true, 5, 'Valorant', 'Ascendant', array['Iron', 'Bronze', 'Silver', 'Gold'], array['Agent mastery', 'Positioning'], 'Learn one reliable setup per site, then practice adjusting it to your teammates’ choices.', 'EU', 1800, null, null, date_trunc('day', now()) + interval '40 hours'),
  (2, '00000000-0000-4000-8000-000000000002', true, 6, 'League of Legends', 'Challenger', array['Iron', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Emerald', 'Diamond', 'Master', 'Grandmaster', 'Challenger'], array['Laning', 'Wave control'], 'We’ll review your first ten minutes and practice trading around minion waves and recall timings.', 'EU', 3000, 59, 4.92, date_trunc('day', now()) + interval '41 hours'),
  (3, '00000000-0000-4000-8000-000000000003', true, 7, 'Rocket League', 'SSL', array['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Champion', 'Grand Champion', 'SSL'], array['Aerials', 'Rotation'], 'We’ll look at your boost usage, then use a training pack to practice takeoffs and recoveries.', 'NA', 2000, 34, 4.91, date_trunc('day', now()) + interval '46 hours')
on conflict (id) do nothing;
insert into private.session_slots(coach_id, starts_at)
select l.coach_id,l.next_at from private.listings l join private.coaches c on c.id=l.coach_id
where c.is_demo and l.next_at > now()
on conflict (coach_id,starts_at) do nothing;
commit;
