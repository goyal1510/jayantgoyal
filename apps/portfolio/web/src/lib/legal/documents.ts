import { PERSON_BRAND } from "@jayantgoyal/web-brand";

const privacyDomain = new URL(PERSON_BRAND.canonicalUrl).hostname;

export type LegalDocumentId = "terms" | "privacy" | "cookies";
export const LEGAL_UPDATED = "5 November 2026";

interface LegalSection {
  title: string;
  paragraphs: string[];
}
interface LegalDocument {
  title: string;
  description: string;
  sections: LegalSection[];
}

/** Public policy copy describes implemented services without inventing retention guarantees. */
export const LEGAL_DOCUMENTS: Record<LegalDocumentId, LegalDocument> = {
  terms: {
    title: "Terms & Conditions",
    description:
      "Terms for Jayant’s Portfolio, Studio, Auth and Admin services.",
    sections: [
      {
        title: "Who these terms cover",
        paragraphs: [
          "These terms describe the use of the websites and services operated by Jayant: the public Portfolio and Blog, Studio’s tools, games and workspaces, Auth’s account services, and the restricted Admin application. These products share an account system where applicable; they are not separate account providers.",
          "Studio account workspaces also have existing versioned account terms. Those terms remain available through the Studio account-terms link below. This page does not change an existing acceptance record or silently replace the version you accepted.",
        ],
      },
      {
        title: "Accounts and access",
        paragraphs: [
          "Provide accurate account information, protect your credentials and recovery methods, and use only accounts and resources you are authorised to access. Access to Admin and restricted product features requires permission; having an account does not automatically grant that access.",
          "Use the Auth account pages to manage your profile, password, connected providers, second factor and sessions. Contact Jayant if you believe your account or content has been accessed without permission. Never send passwords, recovery codes or authentication tokens through the contact form.",
        ],
      },
      {
        title: "Acceptable use",
        paragraphs: [
          "Do not use the services for unlawful activity, harassment, impersonation, distributing malicious content, infringing others’ rights, bypassing access controls or disrupting the services. Automated access must respect authentication, rate limits and the permissions of the resource being accessed.",
          "Only upload or share material you have the right to use. Do not submit other people’s sensitive information without an appropriate basis and their permission where required.",
        ],
      },
      {
        title: "Your content and tool results",
        paragraphs: [
          "You retain your rights to your own content. Operating the features you request requires storing, processing and displaying that content, including through the infrastructure providers described in the Privacy Policy. This operational permission does not transfer ownership of your content.",
          "Check tool results before relying on them. Utilities, games and experimental features are provided as available and can contain mistakes. Keep your own copies of important files and records. Do not use these services as the sole basis for medical, legal, financial or other consequential decisions.",
          "Portfolio writing, artwork and other site materials remain subject to their owners’ rights. Public access does not grant permission to republish them or imply endorsement.",
        ],
      },
      {
        title: "Availability and changes",
        paragraphs: [
          "Features may change, become unavailable or be retired. Continuous availability, error-free output and recovery of every file or record are not guaranteed. Where practical, significant changes affecting stored user content will be communicated through the service or an appropriate contact channel.",
          "Access may be restricted to address abuse, security incidents, legal requirements or a breach of these terms. You may stop using the services and request account or content deletion through the available controls or Contact page.",
        ],
      },
      {
        title: "Responsibility and your rights",
        paragraphs: [
          "You are responsible for how you use the services and for the accuracy, permissions and legality of the content you provide. Nothing on this page excludes rights or liabilities that applicable law does not allow to be excluded.",
          "Questions, disputes and requests should be raised through the Contact page so they can be reviewed. Changes to this page will carry an updated date; any new versioned acceptance required for a product will be handled through that product’s acceptance flow.",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    description:
      "What Jayant’s sites process, why they process it, and how to make a privacy request.",
    sections: [
      {
        title: "Scope and contact",
        paragraphs: [
          "This notice covers personal information processed through Jayant’s Portfolio and Blog, Studio, Auth and Admin. Jayant operates these services. The Contact page is the point of contact for privacy questions, access, correction and deletion requests. Include the relevant product and account email, but do not send passwords or authentication tokens.",
        ],
      },
      {
        title: "Information you provide",
        paragraphs: [
          "Account services process your email, profile name, avatar and information returned by the Google or GitHub sign-in provider you choose. Credentials and authentication factors are handled by the authentication service. Connecting a provider can expose the profile information and permissions shown in that provider’s authorisation flow.",
          "Studio stores information you choose to put in account workspaces, such as files, folders, scratchpad cards, expense records, settings, favourites and online-game activity. Other participants can see information required for an online room or shared interaction. Many public utilities process input in your browser; network-backed features send the information needed to perform the requested operation.",
          "The Contact form processes your name, reply email and message to deliver and respond to your enquiry. Do not include information that is unnecessary for your request.",
        ],
      },
      {
        title: "Information generated by use",
        paragraphs: [
          "Authentication, security and operational systems process request information such as IP addresses, timestamps, browser details, resource identifiers and error or access events. This supports sign-in, abuse prevention, troubleshooting and service reliability. Hosting and network providers may also produce aggregate traffic statistics.",
          "If you accept optional analytics, Google Analytics on public Portfolio and Studio pages measures visits and selected interactions, such as opening content or starting a contact enquiry. The application strips URL query strings and fragments from its page-view metadata. Optional analytics is not enabled by signing in or accepting product terms.",
          "Cookies and local browser storage also remember sessions, privacy choices and features you request, including theme, sidebar and local tool/game preferences. The Cookie Policy explains these categories.",
        ],
      },
      {
        title: "Why information is used",
        paragraphs: [
          "Information is used to provide the features you request, authenticate you, apply permissions, store and retrieve your content, respond to enquiries, protect the services and investigate failures. Optional analytics is used to understand usage and improve the sites only when the browser choice permits it.",
          "The applicable legal basis depends on the activity and jurisdiction, including providing a requested service, legitimate operational and security interests, legal obligations, or consent for optional analytics where used. The cookie controls do not make all processing dependent on consent and do not switch off necessary security operations.",
        ],
      },
      {
        title: "Providers and international processing",
        paragraphs: [
          "Service providers include Vercel for hosting, Supabase for authentication, database and file storage, Cloudflare for network delivery, protection and traffic information, Resend for contact-email delivery, Google and GitHub when you use their sign-in methods, and Google Analytics when you permit optional analytics. Features that explicitly call an external service are also subject to that service’s handling of the submitted request.",
          "These providers may process information in countries other than yours. Processing locations, safeguards and provider retention depend on the service and its configuration. Information may also need to be disclosed to meet legal obligations or address fraud, abuse or security incidents. Public Portfolio content is intentionally public; private workspace content is restricted by product permissions.",
        ],
      },
      {
        title: "Retention and deletion",
        paragraphs: [
          "Account and workspace information is retained to operate your active account and the resources you keep. Delete individual resources using the product controls where offered, or request deletion through Contact. Some product deletion actions first move resources to trash or another recoverable state; follow the product’s permanent-deletion controls when available.",
          "Contact correspondence is kept as needed to respond to and follow up on the enquiry. Operational records, backups and provider-held records can have separate lifecycles. Information may need to be kept longer for security, disputes or legal obligations. This notice does not promise a fixed automatic inactivity-purge schedule or immediate erasure from every provider backup.",
          "Your browser’s optional-analytics choice expires after 180 days unless changed earlier. Changing cookie preferences does not delete existing account content or analytics information already processed. Contact Jayant if you need help with a data-deletion request.",
        ],
      },
      {
        title: "Your choices and requests",
        paragraphs: [
          "You can reject or withdraw optional analytics from Cookie preferences without losing access to the sites. You can manage your account profile and security through Auth and use available product export and deletion controls. Where applicable law provides rights of access, correction, deletion, restriction, objection or portability, use Contact to exercise them. Some information may be needed to verify that a request belongs to you.",
          "You may also have the right to contact your local data-protection authority. These services are not intended to solicit personal information from children. If you believe a child has submitted information that should be removed, contact Jayant.",
        ],
      },
      {
        title: "Security and notice updates",
        paragraphs: [
          "Access controls and security measures are used to protect account and workspace information, but no online service can guarantee absolute security. Keep your credentials private, use available multi-factor authentication and report suspected misuse.",
          "The updated date identifies the current notice. Material changes will be reflected here and, where appropriate, communicated through the affected product. Cookie preferences remain separate from any product-terms acceptance.",
        ],
      },
    ],
  },
  cookies: {
    title: "Cookie Policy",
    description:
      "Cookies, local storage and optional analytics choices across Jayant’s sites.",
    sections: [
      {
        title: "What browser storage does",
        paragraphs: [
          "Cookies are small values sent with requests to a site. Local storage and session storage keep values in your browser. These services use storage for authentication, security, privacy choices and features you request, as well as optional Google Analytics when accepted. A cookie preference is a browser/device choice, not an account-wide setting.",
        ],
      },
      {
        title: "Essential and requested-feature storage",
        paragraphs: [
          "Authentication uses the jg-session-v1 cookie family in supported local environments and the __Secure-jg-session-v1 family on production HTTPS sites. Values can be split into numbered chunks. Authentication and recovery-related storage is managed by the authentication service and may be refreshed or removed as sessions change. Do not share these values.",
          `The jg_privacy_v1 cookie stores only the consent-format version, whether optional analytics is permitted, and the time of that choice. It lasts up to 180 days. Production sites under ${privacyDomain} share it so a choice follows you between those sites. Localhost and preview deployments use their own host-only preference.`,
          "Sidebar state and width, Studio’s versioned terms-acceptance cache, selected themes, and browser-local tool or game settings support features you request. Their lifetimes differ: some are session-only; local storage generally remains until you clear it or the feature replaces it. The browser’s storage tools show the actual keys and current expiry dates. Blocking necessary storage may break sign-in or the corresponding feature.",
        ],
      },
      {
        title: "Optional Google Analytics",
        paragraphs: [
          "Portfolio and Studio can load Google Analytics only after the current browser choice permits it. Its _ga and _ga_* cookies distinguish usage and sessions; other Google Analytics cookie names can include _gid or _gat variants. The application configures its Google Analytics cookies for up to 180 days, although Google can refresh or expire individual values according to the service’s behaviour.",
          "Rejecting or withdrawing the choice disables the application’s Google Analytics collection and removes accessible Google Analytics cookies at the current host and production parent domain. Requests already sent and information already held by a provider cannot be recalled by deleting a cookie. Necessary hosting, security and aggregate network operations are separate from this optional browser-analytics setting.",
          "This preference does not enable advertising or ad personalisation. External websites you choose to open operate their own cookie settings.",
        ],
      },
      {
        title: "Reviewing and changing your choice",
        paragraphs: [
          "Use Cookie preferences in the footer, or Legal & privacy on narrow layouts, to reopen the controls. A highlighted check means optional analytics is accepted; a highlighted cross means it is rejected; an outlined badge means no current choice is saved. Essential storage remains enabled in all three states.",
          "Accept optional, Reject optional and Save preferences apply the displayed choice. You do not need to sign in. Production sibling tabs re-check the shared choice when focused and while visible. Choices do not transfer to a different browser, device or unrelated preview host. Clearing browser cookies removes the saved choice and optional analytics returns to off until accepted again.",
          "Use your browser settings to inspect, remove or block cookies and local storage. Browser privacy tools may block analytics even after you accept it. If first-party cookie storage is blocked, the controls report that the choice could not be saved rather than claiming it persisted.",
        ],
      },
    ],
  },
};
