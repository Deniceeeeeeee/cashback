insert into public.cashback_rules (app, membership_tier, lower_bound, upper_bound, cashback_rate, effective_from) values
('plasma', 'core', 0, 1000, 0.03, '2024-01-01'),
('plasma', 'core', 1000, 2000, 0.02, '2024-01-01'),
('plasma', 'core', 2000, 3000, 0.01, '2024-01-01'),
('plasma', 'core', 3000, null, 0.0025, '2024-01-01'),
('etherfi', 'core', 0, 2000, 0.03, '2024-01-01'),
('etherfi', 'core', 2000, 3000, 0.01, '2024-01-01'),
('etherfi', 'core', 3000, null, 0.005, '2024-01-01')
on conflict do nothing;
