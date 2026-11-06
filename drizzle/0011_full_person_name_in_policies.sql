-- Publish corrected copies; keep the original releases and approvals immutable.
INSERT INTO iam.policy_versions (
  product_key, policy_key, version, title, summary, content,
  effective_at, published_at, is_required, legacy_policy_version_id
)
SELECT product_key, policy_key, '2026-11-06.1', title,
  replace(summary, 'Jayant’s', 'Jayant Goyal’s'),
  replace(content, 'Jayant’s', 'Jayant Goyal’s'),
  now(), now(), is_required, legacy_policy_version_id
FROM iam.policy_versions
WHERE product_key='auth' AND policy_key IN ('terms','privacy','cookies')
  AND version='2026-11-06';
