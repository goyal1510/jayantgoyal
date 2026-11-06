import {policyRoute} from "@jayantgoyal/web-auth/policy-route";
import {createSupabaseServerClient} from "@/lib/supabase/server";
export const {GET,POST} = policyRoute(createSupabaseServerClient,"studio");
