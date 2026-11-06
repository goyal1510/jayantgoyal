ALTER TABLE "iam"."policy_versions" ADD COLUMN "title" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "iam"."policy_versions" ADD COLUMN "summary" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "iam"."policy_versions" ADD COLUMN "content" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "iam"."policy_versions" ADD COLUMN "published_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "iam"."policy_versions" ADD CONSTRAINT "policy_versions_published_content_check" CHECK (published_at IS NULL OR (length(btrim(title)) > 0 AND length(btrim(content)) > 0));
--> statement-breakpoint
CREATE POLICY "policy_versions_public_read" ON "iam"."policy_versions" AS PERMISSIVE FOR SELECT TO "anon" USING (published_at IS NOT NULL AND published_at <= now());
--> statement-breakpoint
CREATE POLICY "policy_versions_admin_read" ON "iam"."policy_versions" AS PERMISSIVE FOR SELECT TO "jg_admin" USING ((select exists(select 1 from iam.current_capabilities where capability_key = 'admin.policies.manage')));
--> statement-breakpoint
CREATE POLICY "policy_versions_admin_insert" ON "iam"."policy_versions" AS PERMISSIVE FOR INSERT TO "jg_admin" WITH CHECK (published_at IS NULL AND (select exists(select 1 from iam.current_capabilities where capability_key = 'admin.policies.manage')));
--> statement-breakpoint
CREATE POLICY "policy_versions_admin_update_draft" ON "iam"."policy_versions" AS PERMISSIVE FOR UPDATE TO "jg_admin" USING (published_at IS NULL AND (select exists(select 1 from iam.current_capabilities where capability_key = 'admin.policies.manage'))) WITH CHECK ((select exists(select 1 from iam.current_capabilities where capability_key = 'admin.policies.manage')));
--> statement-breakpoint
ALTER POLICY "policy_versions_select_authenticated" ON "iam"."policy_versions" TO authenticated USING (published_at IS NOT NULL OR (select exists(select 1 from iam.current_capabilities where capability_key = 'admin.policies.manage')));

--> statement-breakpoint
GRANT USAGE ON SCHEMA iam TO anon, jg_portfolio;
GRANT SELECT ON iam.policy_versions TO anon;
GRANT SELECT, INSERT, UPDATE ON iam.policy_versions TO jg_admin;
--> statement-breakpoint
INSERT INTO iam.capabilities(key,product_key,resource,action,description,is_sensitive) SELECT 'admin.policies.manage','admin','policies','manage','Draft and publish immutable legal policy releases',true FROM iam.products WHERE key='admin';
INSERT INTO iam.role_capabilities(role_key,capability_key) SELECT r.key,c.key FROM iam.roles r CROSS JOIN iam.capabilities c WHERE r.key='admin.full_access' AND c.key='admin.policies.manage';
--> statement-breakpoint
UPDATE iam.policy_versions SET title='Studio Terms & Conditions',summary='The original Studio account terms, preserved with their existing acceptance records.',content='## 1. Introduction

Welcome to Studio. This web service provides practical tools, experiments, and account-backed workspaces. By accessing or using this service, you acknowledge and agree to be bound by these Terms and Conditions ("Terms").

This service is operated by Jayant Goyal as an individual developer showcasing web development skills, experimental features, and technical capabilities.

## 2. Educational & Experimental Nature

### Purpose Statement

- This is primarily a learning and demonstration service

- Features may be experimental, incomplete, or subject to sudden changes

- Technical implementations are for showcase and educational purposes

- Some features may intentionally demonstrate edge cases or specific technical solutions

- The service may include beta features that are still in development

As this is a portfolio project, you may encounter features that are works in progress, experimental implementations, or demonstrations of specific technologies. The service may not always represent production-ready software.

## 3. Critical Data Warning

### STRICT WARNING

DO NOT STORE SENSITIVE, CONFIDENTIAL, OR CRITICAL DATA on this service.

- Personal Information: SSN, passport numbers, government IDs

- Financial Data: Credit card numbers, bank details, cryptocurrency keys

- Credentials: Passwords, API keys, security tokens, private keys

- Health Data: Medical records, health information, prescriptions

- Intellectual Property: Unpatented inventions, trade secrets

- Legal Documents: Contracts, legal agreements, sensitive correspondence

- Irreplaceable Data: Unique work, personal memories, one-of-a-kind files

## 4. Data Management Policies

### Data Retention

- • User account data: Retained while account is active

- • Inactive accounts (>180 days): May be purged

- • Backups: No guaranteed backup retention

### Privacy Expectations

- • User data: Basic security measures applied

- • No GDPR/CCPA compliance guaranteed

- • Analytics data collected for improvement

## 5. Limitation of Liability

USE THIS PLATFORM AT YOUR OWN RISK

To the fullest extent permitted by law, Studio and its owner will not be liable for:

- Data Loss: Any loss, corruption, or unauthorized access to your data

- Service Issues: Downtime, interruptions, or degraded performance

- Technical Problems: Bugs, errors, crashes, or unexpected behavior

- Security Breaches: Hacks, data leaks, or unauthorized access

- Financial Loss: Any direct, indirect, or consequential damages

- Third-Party Issues: Problems with external services or integrations

No warranties of any kind are provided, including but not limited to warranties of merchantability, fitness for a particular purpose, or non-infringement.

## 6. User Account Terms

### Account Responsibilities

- Provide accurate and complete registration information

- Maintain the confidentiality of your login credentials

- Accept responsibility for all activities under your account

- Notify us immediately of any unauthorized access

- Not share your account with others

- Not create multiple accounts without permission

### Account Termination

We reserve the right to suspend or terminate accounts that:

- Violate these Terms

- Engage in abusive or harmful behavior

- Attempt to exploit or damage the service

- Are inactive for extended periods

## 7. Acceptable Use Policy

You agree not to use the service to:

- Upload or distribute malware, viruses, or harmful code

- Engage in hacking, scraping, or unauthorized access attempts

- Overload or attempt to crash the service (DoS attacks)

- Upload illegal, offensive, or inappropriate content

- Violate intellectual property rights of others

- Impersonate others or provide false information

- Use for commercial purposes without permission

## 8. Technical Requirements & Limitations

### Service Limitations

- • Storage Limits: Accounts may have storage limitations

- • Rate Limits: API and request limits may apply

- • Browser Support: Modern browsers required (Chrome, Firefox, Safari, Edge latest versions)

- • Mobile Experience: May vary by device and browser

- • Feature Availability: Some features may be region-restricted

## 9. Intellectual Property

All service code, design, content, and branding are the property of Jayant Goyalunless otherwise stated. You may not copy, modify, distribute, or create derivative works without explicit permission.

Content you upload remains your property, but you grant us a license to store, process, and display it as necessary to provide the service.

## 10. Changes to Terms

We reserve the right to modify these Terms at any time. When we make changes, we will update the "Last Updated" date at the top of these Terms.

Continued use of the service after changes constitutes your acceptance of the updated Terms. It is your responsibility to review these Terms periodically.

## 11. Contact & Support

For questions about these Terms, technical issues, or general inquiries:

Email: goyal151002@gmail.com

Portfolio: jayantgoyal.com

Note: As this is a personal portfolio project, response times may vary. For urgent matters, please be patient as this is not a commercial service.

## Final Acknowledgement

By clicking "Accept & Continue", you acknowledge that:

- You have read and understood these Terms and Conditions

- You will not store sensitive or critical data on this service

- You accept the risks associated with using an educational/experimental service

- You understand the limitations of liability outlined above',published_at=effective_at WHERE product_key='studio' AND policy_key='terms' AND version='2026-01-26';
--> statement-breakpoint
INSERT INTO iam.policy_versions(product_key,policy_key,version,title,summary,content,effective_at,published_at,is_required) SELECT 'auth','terms','2026-11-06','Terms & Conditions','Terms for Jayant’s Portfolio, Studio, Auth and Admin services.','## About these terms

These terms cover Jayant’s public sites and account services. The Studio service conditions below retain the substance of the original 26 January 2026 terms. Previously accepted versions remain available in the version history. New versions marked as requiring acceptance must be reviewed explicitly before continuing.

## 1. Introduction

Welcome to Studio. This web service provides practical tools, experiments, and account-backed workspaces. By accessing or using this service, you acknowledge and agree to be bound by these Terms and Conditions ("Terms").

This service is operated by Jayant Goyal as an individual developer showcasing web development skills, experimental features, and technical capabilities.

## 2. Educational & Experimental Nature

### Purpose Statement

- This is primarily a learning and demonstration service

- Features may be experimental, incomplete, or subject to sudden changes

- Technical implementations are for showcase and educational purposes

- Some features may intentionally demonstrate edge cases or specific technical solutions

- The service may include beta features that are still in development

As this is a portfolio project, you may encounter features that are works in progress, experimental implementations, or demonstrations of specific technologies. The service may not always represent production-ready software.

## 3. Critical Data Warning

### STRICT WARNING

DO NOT STORE SENSITIVE, CONFIDENTIAL, OR CRITICAL DATA on this service.

- Personal Information: SSN, passport numbers, government IDs

- Financial Data: Credit card numbers, bank details, cryptocurrency keys

- Credentials: Passwords, API keys, security tokens, private keys

- Health Data: Medical records, health information, prescriptions

- Intellectual Property: Unpatented inventions, trade secrets

- Legal Documents: Contracts, legal agreements, sensitive correspondence

- Irreplaceable Data: Unique work, personal memories, one-of-a-kind files

## 4. Data Management Policies

### Data Retention

- • User account data: Retained while account is active

- • Inactive accounts (>180 days): May be purged

- • Backups: No guaranteed backup retention

### Privacy Expectations

- • User data: Basic security measures applied

- • No GDPR/CCPA compliance guaranteed

- • Analytics data collected for improvement

## 5. Limitation of Liability

USE THIS PLATFORM AT YOUR OWN RISK

To the fullest extent permitted by law, Studio and its owner will not be liable for:

- Data Loss: Any loss, corruption, or unauthorized access to your data

- Service Issues: Downtime, interruptions, or degraded performance

- Technical Problems: Bugs, errors, crashes, or unexpected behavior

- Security Breaches: Hacks, data leaks, or unauthorized access

- Financial Loss: Any direct, indirect, or consequential damages

- Third-Party Issues: Problems with external services or integrations

No warranties of any kind are provided, including but not limited to warranties of merchantability, fitness for a particular purpose, or non-infringement.

## 6. User Account Terms

### Account Responsibilities

- Provide accurate and complete registration information

- Maintain the confidentiality of your login credentials

- Accept responsibility for all activities under your account

- Notify us immediately of any unauthorized access

- Not share your account with others

- Not create multiple accounts without permission

### Account Termination

We reserve the right to suspend or terminate accounts that:

- Violate these Terms

- Engage in abusive or harmful behavior

- Attempt to exploit or damage the service

- Are inactive for extended periods

## 7. Acceptable Use Policy

You agree not to use the service to:

- Upload or distribute malware, viruses, or harmful code

- Engage in hacking, scraping, or unauthorized access attempts

- Overload or attempt to crash the service (DoS attacks)

- Upload illegal, offensive, or inappropriate content

- Violate intellectual property rights of others

- Impersonate others or provide false information

- Use for commercial purposes without permission

## 8. Technical Requirements & Limitations

### Service Limitations

- • Storage Limits: Accounts may have storage limitations

- • Rate Limits: API and request limits may apply

- • Browser Support: Modern browsers required (Chrome, Firefox, Safari, Edge latest versions)

- • Mobile Experience: May vary by device and browser

- • Feature Availability: Some features may be region-restricted

## 9. Intellectual Property

All service code, design, content, and branding are the property of Jayant Goyalunless otherwise stated. You may not copy, modify, distribute, or create derivative works without explicit permission.

Content you upload remains your property, but you grant us a license to store, process, and display it as necessary to provide the service.

## 10. Changes to Terms

We reserve the right to modify these Terms at any time. When we make changes, we will update the "Last Updated" date at the top of these Terms.

When a new required version takes effect, you will be asked to review and accept that exact version before continuing. Earlier approvals remain part of your account history.

## 11. Contact & Support

For questions about these Terms, technical issues, or general inquiries:

Email: goyal151002@gmail.com

Portfolio: jayantgoyal.com

Note: As this is a personal portfolio project, response times may vary. For urgent matters, please be patient as this is not a commercial service.

## Final Acknowledgement

By clicking "Accept & Continue", you acknowledge that:

- You have read and understood these Terms and Conditions

- You will not store sensitive or critical data on this service

- You accept the risks associated with using an educational/experimental service

- You understand the limitations of liability outlined above',now(),now(),true FROM iam.products WHERE key='auth';
--> statement-breakpoint
INSERT INTO iam.policy_versions(product_key,policy_key,version,title,summary,content,effective_at,published_at,is_required) SELECT 'auth','privacy','2026-11-06','Privacy Policy','What Jayant’s sites process, why they process it, and how to make a privacy request.','## Scope and contact

This notice covers personal information processed through Jayant’s Portfolio and Blog, Studio, Auth and Admin. Jayant operates these services. The Contact page is the point of contact for privacy questions, access, correction and deletion requests. Include the relevant product and account email, but do not send passwords or authentication tokens.

## Information you provide

Account services process your email, profile name, avatar and information returned by the Google or GitHub sign-in provider you choose. Credentials and authentication factors are handled by the authentication service. Connecting a provider can expose the profile information and permissions shown in that provider’s authorisation flow.

Studio stores information you choose to put in account workspaces, such as files, folders, scratchpad cards, expense records, settings, favourites and online-game activity. Other participants can see information required for an online room or shared interaction. Many public utilities process input in your browser; network-backed features send the information needed to perform the requested operation.

The Contact form processes your name, reply email and message to deliver and respond to your enquiry. Do not include information that is unnecessary for your request.

## Information generated by use

Authentication, security and operational systems process request information such as IP addresses, timestamps, browser details, resource identifiers and error or access events. This supports sign-in, abuse prevention, troubleshooting and service reliability. Hosting and network providers may also produce aggregate traffic statistics.

If you accept optional analytics, Google Analytics on public Portfolio and Studio pages measures visits and selected interactions, such as opening content or starting a contact enquiry. The application strips URL query strings and fragments from its page-view metadata. Optional analytics is not enabled by signing in or accepting product terms.

Cookies and local browser storage also remember sessions, privacy choices and features you request, including theme, sidebar and local tool/game preferences. The Cookie Policy explains these categories.

## Why information is used

Information is used to provide the features you request, authenticate you, apply permissions, store and retrieve your content, respond to enquiries, protect the services and investigate failures. Optional analytics is used to understand usage and improve the sites only when the browser choice permits it.

The applicable legal basis depends on the activity and jurisdiction, including providing a requested service, legitimate operational and security interests, legal obligations, or consent for optional analytics where used. The cookie controls do not make all processing dependent on consent and do not switch off necessary security operations.

## Providers and international processing

Service providers include Vercel for hosting, Supabase for authentication, database and file storage, Cloudflare for network delivery, protection and traffic information, Resend for contact-email delivery, Google and GitHub when you use their sign-in methods, and Google Analytics when you permit optional analytics. Features that explicitly call an external service are also subject to that service’s handling of the submitted request.

These providers may process information in countries other than yours. Processing locations, safeguards and provider retention depend on the service and its configuration. Information may also need to be disclosed to meet legal obligations or address fraud, abuse or security incidents. Public Portfolio content is intentionally public; private workspace content is restricted by product permissions.

## Retention and deletion

Account and workspace information is retained to operate your active account and the resources you keep. Delete individual resources using the product controls where offered, or request deletion through Contact. Some product deletion actions first move resources to trash or another recoverable state; follow the product’s permanent-deletion controls when available.

Contact correspondence is kept as needed to respond to and follow up on the enquiry. Operational records, backups and provider-held records can have separate lifecycles. Information may need to be kept longer for security, disputes or legal obligations. This notice does not promise a fixed automatic inactivity-purge schedule or immediate erasure from every provider backup.

Your browser’s optional-analytics choice expires after 180 days unless changed earlier. Changing cookie preferences does not delete existing account content or analytics information already processed. Contact Jayant if you need help with a data-deletion request.

## Your choices and requests

You can reject or withdraw optional analytics from Cookie preferences without losing access to the sites. You can manage your account profile and security through Auth and use available product export and deletion controls. Where applicable law provides rights of access, correction, deletion, restriction, objection or portability, use Contact to exercise them. Some information may be needed to verify that a request belongs to you.

You may also have the right to contact your local data-protection authority. These services are not intended to solicit personal information from children. If you believe a child has submitted information that should be removed, contact Jayant.

## Security and notice updates

Access controls and security measures are used to protect account and workspace information, but no online service can guarantee absolute security. Keep your credentials private, use available multi-factor authentication and report suspected misuse.

The updated date identifies the current notice. Material changes will be reflected here and, where appropriate, communicated through the affected product. Cookie preferences remain separate from any product-terms acceptance.',now(),now(),false FROM iam.products WHERE key='auth';
--> statement-breakpoint
INSERT INTO iam.policy_versions(product_key,policy_key,version,title,summary,content,effective_at,published_at,is_required) SELECT 'auth','cookies','2026-11-06','Cookie Policy','Cookies, local storage and optional analytics choices across Jayant’s sites.','## What browser storage does

Cookies are small values sent with requests to a site. Local storage and session storage keep values in your browser. These services use storage for authentication, security, privacy choices and features you request, as well as optional Google Analytics when accepted. A cookie preference is a browser/device choice, not an account-wide setting.

## Essential and requested-feature storage

Authentication uses the jg-session-v1 cookie family in supported local environments and the __Secure-jg-session-v1 family on production HTTPS sites. Values can be split into numbered chunks. Authentication and recovery-related storage is managed by the authentication service and may be refreshed or removed as sessions change. Do not share these values.

The jg_privacy_v1 cookie stores only the consent-format version, whether optional analytics is permitted, and the time of that choice. It lasts up to 180 days. Production sites under jayantgoyal.com share it so a choice follows you between those sites. Localhost and preview deployments use their own host-only preference.

Sidebar state and width, Studio’s versioned terms-acceptance cache, selected themes, and browser-local tool or game settings support features you request. Their lifetimes differ: some are session-only; local storage generally remains until you clear it or the feature replaces it. The browser’s storage tools show the actual keys and current expiry dates. Blocking necessary storage may break sign-in or the corresponding feature.

## Optional Google Analytics

Portfolio and Studio can load Google Analytics only after the current browser choice permits it. Its _ga and _ga_* cookies distinguish usage and sessions; other Google Analytics cookie names can include _gid or _gat variants. The application configures its Google Analytics cookies for up to 180 days, although Google can refresh or expire individual values according to the service’s behaviour.

Rejecting or withdrawing the choice disables the application’s Google Analytics collection and removes accessible Google Analytics cookies at the current host and production parent domain. Requests already sent and information already held by a provider cannot be recalled by deleting a cookie. Necessary hosting, security and aggregate network operations are separate from this optional browser-analytics setting.

This preference does not enable advertising or ad personalisation. External websites you choose to open operate their own cookie settings.

## Reviewing and changing your choice

Use Cookie preferences in the footer, or Legal & privacy on narrow layouts, to reopen the controls. A highlighted check means optional analytics is accepted; a highlighted cross means it is rejected; an outlined badge means no current choice is saved. Essential storage remains enabled in all three states.

Accept optional, Reject optional and Save preferences apply the displayed choice. You do not need to sign in. Production sibling tabs re-check the shared choice when focused and while visible. Choices do not transfer to a different browser, device or unrelated preview host. Clearing browser cookies removes the saved choice and optional analytics returns to off until accepted again.

Use your browser settings to inspect, remove or block cookies and local storage. Browser privacy tools may block analytics even after you accept it. If first-party cookie storage is blocked, the controls report that the choice could not be saved rather than claiming it persisted.',now(),now(),false FROM iam.products WHERE key='auth';
