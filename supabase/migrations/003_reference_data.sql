-- Legitimate reference data only. No demonstration incidents, drainage assets,
-- organisations or real-world infrastructure records are created here.
insert into public.incident_categories (slug, name, description, sort_order) values
  ('blocked-drainage', 'Blocked drainage', 'Debris, sediment or an obstruction restricting water flow.', 1),
  ('flooding', 'Flooding', 'Water entering roads, properties or public spaces.', 2),
  ('structural-damage', 'Structural damage', 'Cracks, collapse or damage to drainage infrastructure.', 3),
  ('incomplete-infrastructure', 'Incomplete drainage infrastructure', 'A missing or unfinished drainage connection or structure.', 4),
  ('culvert-problems', 'Culvert problems', 'Blockage, damage or erosion affecting a culvert.', 5),
  ('standing-water', 'Standing water', 'Water remaining in an area after rainfall.', 6),
  ('erosion', 'Erosion around drainage structures', 'Soil loss around channels, inlets or supporting structures.', 7),
  ('other', 'Other drainage-related observations', 'Another drainage concern that does not fit the categories above.', 8)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order;

insert into public.data_sources (name, source_type, provider, url, attribution, verification_status)
values ('OpenStreetMap', 'open_data', 'OpenStreetMap Foundation', 'https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors', 'verified')
on conflict (name) do nothing;
