import type { Session, SupabaseClient, User } from "@supabase/supabase-js";

/**
 * Install only on a newly created server request client. Share live Auth checks
 * within that request, keyed by the exact token; never cache IAM/RLS decisions.
 * Session changes invalidate results, including same-token profile updates.
 */
export function reuseRequestAuth<T extends SupabaseClient>(client: T): T {
  const auth = client.auth;
  const getUser = auth.getUser.bind(auth);
  const getClaims = auth.getClaims.bind(auth);
  let userToken: string | undefined;
  let userResult: ReturnType<typeof getUser> | undefined;
  let claimsToken: string | undefined;
  let claimsResult: ReturnType<typeof getClaims> | undefined;
  auth.onAuthStateChange(() => {
    userResult = undefined;
    claimsResult = undefined;
  });
  // Only successful server-to-server credential/code exchanges can seed this
  // cache. Cookie sessions and auth-state events are not identity evidence.
  function rememberExchange(result: {
    data: { session: Session | null; user: User | null };
    error: unknown;
  }) {
    const { session, user } = result.data;
    if (
      result.error ||
      !session?.access_token ||
      !user ||
      session.user.id !== user.id ||
      !session.expires_at ||
      session.expires_at <= Date.now() / 1000
    )
      return;
    userToken = session.access_token;
    userResult = Promise.resolve({ data: { user }, error: null });
  }
  const signInWithPassword = auth.signInWithPassword.bind(auth);
  auth.signInWithPassword = async (...args) => {
    const result = await signInWithPassword(...args);
    rememberExchange(result);
    return result;
  };
  const exchangeCodeForSession = auth.exchangeCodeForSession.bind(auth);
  auth.exchangeCodeForSession = async (...args) => {
    const result = await exchangeCodeForSession(...args);
    rememberExchange(result);
    return result;
  };
  const verifyOtp = auth.verifyOtp.bind(auth);
  auth.verifyOtp = async (...args) => {
    const result = await verifyOtp(...args);
    rememberExchange(result);
    return result;
  };
  auth.getUser = async (jwt) => {
    const session = jwt ? undefined : await auth.getSession();
    const token = jwt ?? session?.data.session?.access_token;
    if (session?.error || !token) return getUser(jwt);
    if (!userResult || userToken !== token) {
      userToken = token;
      userResult = getUser(token);
    }
    return userResult;
  };
  auth.getClaims = async (jwt, options) => {
    // Explicit verification options retain the SDK's original behavior.
    if (options) return getClaims(jwt, options);
    const session = jwt ? undefined : await auth.getSession();
    const token = jwt ?? session?.data.session?.access_token;
    if (session?.error || !token) return getClaims(jwt);
    if (!claimsResult || claimsToken !== token) {
      claimsToken = token;
      claimsResult = getClaims(token);
    }
    const result = await claimsResult;
    if (
      result.data?.claims.exp &&
      result.data.claims.exp <= Date.now() / 1000
    ) {
      // A long request must not extend the lifetime of a previously valid JWT.
      claimsResult = undefined;
      return getClaims(token);
    }
    return result;
  };
  return client;
}
