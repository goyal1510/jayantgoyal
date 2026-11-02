-- Editorial correction only; retain the remaining career story and SEO metadata.
UPDATE portfolio.about SET
  headline = 'I build the interface, the data model, and the workflows that connect them.',
  story[1] = 'Based in Hyderabad, I’m an Associate Product Engineer at Neuraoak, working on CodeSync RCM and CodeSync Capture. My work spans healthcare operations, integrations, and automation.',
  updated_at = now()
WHERE id = '302c0367-c9cc-4bf0-b4b3-c89bb32793bb';
