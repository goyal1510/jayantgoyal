import {
  PERSON_IDENTITY,
  PRODUCT_IDENTITIES,
  type ProductId,
} from "@jayantgoyal/identity";

export * from "./assets";

export const PERSON_BRAND = {
  ...PERSON_IDENTITY,
  canonicalUrl: PRODUCT_IDENTITIES.portfolio.canonicalOrigin,
} as const;

export const APP_BRANDS = {
  portfolio: {
    ...PRODUCT_IDENTITIES.portfolio,
    canonicalUrl: PRODUCT_IDENTITIES.portfolio.canonicalOrigin,
    defaultTitle: `${PERSON_IDENTITY.name} | Full-Stack Software Engineer`,
    titleTemplate: `%s | ${PERSON_IDENTITY.name}`,
    description: `The portfolio of ${PERSON_IDENTITY.name}, a full-stack software engineer shaping clear, dependable digital products from idea through delivery.`,
  },
  studio: {
    ...PRODUCT_IDENTITIES.studio,
    canonicalUrl: PRODUCT_IDENTITIES.studio.canonicalOrigin,
    defaultTitle: `Studio | ${PERSON_IDENTITY.name}`,
    titleTemplate: `%s | ${PERSON_IDENTITY.name}`,
    description: `Explore apps, developer tools, games, personal workspaces, and experiments shaped by ${PERSON_IDENTITY.name}.`,
  },
  admin: {
    ...PRODUCT_IDENTITIES.admin,
    canonicalUrl: PRODUCT_IDENTITIES.admin.canonicalOrigin,
    defaultTitle: `Admin | ${PERSON_IDENTITY.name}`,
    titleTemplate: `%s | ${PERSON_IDENTITY.name}`,
    description: `Private administration for ${PERSON_IDENTITY.name}'s portfolio content and application operations.`,
  },
  auth: {
    ...PRODUCT_IDENTITIES.auth,
    canonicalUrl: PRODUCT_IDENTITIES.auth.canonicalOrigin,
    defaultTitle: `Auth | ${PERSON_IDENTITY.name}`,
    titleTemplate: `%s | ${PERSON_IDENTITY.name}`,
    description: `Secure sign-in and account security for ${PERSON_IDENTITY.name}'s applications.`,
  },
} as const satisfies Record<ProductId, object>;

const SOCIAL_PREVIEW_VERSION = "20261022";

export const APP_SOCIAL_PREVIEW_IMAGES = {
  portfolio: {
    url: `${PRODUCT_IDENTITIES.portfolio.canonicalOrigin}/images/social/portfolio-preview.jpg?v=${SOCIAL_PREVIEW_VERSION}`,
    width: 1200,
    height: 630,
    type: "image/jpeg",
    alt: `${PERSON_IDENTITY.name}'s Full-Stack Software Engineer portfolio`,
  },
  studio: {
    url: `${PRODUCT_IDENTITIES.studio.canonicalOrigin}/images/social/studio-preview.jpg?v=${SOCIAL_PREVIEW_VERSION}`,
    width: 1200,
    height: 630,
    type: "image/jpeg",
    alt: `Studio apps, tools, and experiments by ${PERSON_IDENTITY.name}`,
  },
  admin: {
    url: `${PRODUCT_IDENTITIES.admin.canonicalOrigin}/images/social/admin-preview.jpg?v=${SOCIAL_PREVIEW_VERSION}`,
    width: 1200,
    height: 630,
    type: "image/jpeg",
    alt: `Admin content management system by ${PERSON_IDENTITY.name}`,
  },
  auth: {
    url: `${PRODUCT_IDENTITIES.auth.canonicalOrigin}/images/social/auth-preview.jpg?v=${SOCIAL_PREVIEW_VERSION}`,
    width: 1200,
    height: 630,
    type: "image/jpeg",
    alt: `Auth account security application by ${PERSON_IDENTITY.name}`,
  },
} as const;

export type AppBrandId = keyof typeof APP_BRANDS;
export type AppBrand = (typeof APP_BRANDS)[AppBrandId];

export function formatAppPageTitle(
  appId: AppBrandId,
  pageTitle: string,
): string {
  return APP_BRANDS[appId].titleTemplate.replace("%s", pageTitle);
}
