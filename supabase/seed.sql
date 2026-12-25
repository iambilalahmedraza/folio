-- Safe to run more than once: existing rows, including edited documents, are left alone.

insert into public.users (id, name, email, avatar_color) values
  ('11111111-1111-4111-8111-111111111111', 'Bilal Ahmed', 'bilal@example.com', '#4F46E5'),
  ('22222222-2222-4222-8222-222222222222', 'Sarah Chen',  'sarah@example.com', '#0F766E'),
  ('33333333-3333-4333-8333-333333333333', 'Alex Morgan', 'alex@example.com',  '#B45309')
on conflict do nothing;

insert into public.documents (id, title, content, plain_text, owner_id, created_at, updated_at) values
(
  'a0000000-0000-4000-8000-000000000001',
  'Product Roadmap Q3',
  $json${"type":"doc","content":[
    {"type":"paragraph","content":[{"type":"text","text":"Our goal this quarter is to make the first week with the product "},{"type":"text","marks":[{"type":"bold"}],"text":"obviously useful"},{"type":"text","text":" for new teams."}]},
    {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Priorities"}]},
    {"type":"orderedList","attrs":{"start":1},"content":[
      {"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Shorten setup from five steps to two"}]}]},
      {"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Let teams import existing documents"}]}]},
      {"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Make sharing permissions easier to understand"}]}]}]},
    {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Not this quarter"}]},
    {"type":"paragraph","content":[{"type":"text","text":"Mobile apps and public templates. Both depend on what we learn from onboarding."}]}
  ]}$json$,
  'Our goal this quarter is to make the first week with the product obviously useful for new teams. Priorities Shorten setup from five steps to two Let teams import existing documents Make sharing permissions easier to understand Not this quarter Mobile apps and public templates. Both depend on what we learn from onboarding.',
  '11111111-1111-4111-8111-111111111111', now() - interval '21 days', now() - interval '3 hours'
),
(
  'a0000000-0000-4000-8000-000000000002',
  'Engineering Onboarding Guide',
  $json${"type":"doc","content":[
    {"type":"paragraph","content":[{"type":"text","text":"Welcome to the team. Aim to ship one small change in your first week."}]},
    {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Day one"}]},
    {"type":"bulletList","content":[
      {"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Get access to the repository and staging"}]}]},
      {"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Meet your onboarding partner"}]}]}]},
    {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Run the project"}]},
    {"type":"codeBlock","attrs":{"language":null},"content":[{"type":"text","text":"npm install\nnpm run dev"}]},
    {"type":"blockquote","content":[{"type":"paragraph","content":[{"type":"text","text":"If a setup step is wrong, fixing this guide is a great first change."}]}]}
  ]}$json$,
  'Welcome to the team. Aim to ship one small change in your first week. Day one Get access to the repository and staging Meet your onboarding partner Run the project npm install npm run dev If a setup step is wrong, fixing this guide is a great first change.',
  '11111111-1111-4111-8111-111111111111', now() - interval '40 days', now() - interval '6 days'
),
(
  'a0000000-0000-4000-8000-000000000003',
  'Weekly Team Meeting Notes',
  $json${"type":"doc","content":[
    {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Updates"}]},
    {"type":"bulletList","content":[
      {"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","marks":[{"type":"bold"}],"text":"Import:"},{"type":"text","text":" ready for internal testing"}]}]},
      {"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","marks":[{"type":"bold"}],"text":"Sharing:"},{"type":"text","text":" permission wording is being reviewed"}]}]}]},
    {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Actions"}]},
    {"type":"orderedList","attrs":{"start":1},"content":[
      {"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Bilal to test import with real meeting notes"}]}]},
      {"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Sarah to share the revised wording"}]}]}]}
  ]}$json$,
  'Updates Import: ready for internal testing Sharing: permission wording is being reviewed Actions Bilal to test import with real meeting notes Sarah to share the revised wording',
  '22222222-2222-4222-8222-222222222222', now() - interval '9 days', now() - interval '1 day'
),
(
  'a0000000-0000-4000-8000-000000000004',
  'Design System Guidelines',
  $json${"type":"doc","content":[
    {"type":"paragraph","content":[{"type":"text","text":"Use the simplest component that does the job. "},{"type":"text","marks":[{"type":"italic"}],"text":"Consistency beats novelty."}]},
    {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Spacing"}]},
    {"type":"paragraph","content":[{"type":"text","text":"Work in multiples of 8px. Use 4px only inside compact controls."}]},
    {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Color"}]},
    {"type":"bulletList","content":[
      {"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Indigo marks the primary action"}]}]},
      {"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Never use color as the only signal"}]}]}]}
  ]}$json$,
  'Use the simplest component that does the job. Consistency beats novelty. Spacing Work in multiples of 8px. Use 4px only inside compact controls. Color Indigo marks the primary action Never use color as the only signal',
  '33333333-3333-4333-8333-333333333333', now() - interval '30 days', now() - interval '4 days'
),
(
  'a0000000-0000-4000-8000-000000000005',
  'Customer Research Summary',
  $json${"type":"doc","content":[
    {"type":"paragraph","content":[{"type":"text","text":"Example findings from a round of customer interviews."}]},
    {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"What we heard"}]},
    {"type":"blockquote","content":[{"type":"paragraph","content":[{"type":"text","text":"I never know whether the person I sent it to can actually open it."}]}]},
    {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"What it means"}]},
    {"type":"paragraph","content":[{"type":"text","text":"People want to see who has access "},{"type":"text","marks":[{"type":"underline"}],"text":"before"},{"type":"text","text":" they share a link."}]}
  ]}$json$,
  'Example findings from a round of customer interviews. What we heard I never know whether the person I sent it to can actually open it. What it means People want to see who has access before they share a link.',
  '11111111-1111-4111-8111-111111111111', now() - interval '14 days', now() - interval '2 days'
)
on conflict do nothing;

insert into public.document_shares (document_id, user_id, permission) values
  ('a0000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'editor'),
  ('a0000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'editor'),
  ('a0000000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', 'viewer')
on conflict do nothing;

insert into public.document_stars (document_id, user_id) values
  ('a0000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111')
on conflict do nothing;
