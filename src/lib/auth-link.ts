export const AUTH_CALLBACK_PATH = "/auth/callback";

/**
 * Invites sent from the Supabase dashboard return to the Site URL (the home page) with the session
 * tokens, or an error, in the URL hash. Only the callback page reads them, so this script, which
 * runs in <head> before anything else on every page, forwards such a hash there.
 * Plain ES5 on purpose: it is inlined as a string, not bundled.
 */
export const AUTH_LINK_BOOT_SCRIPT = `(function(){try{
var p=location.pathname,h=location.hash;
if(p==="${AUTH_CALLBACK_PATH}"||!h)return;
var q=new URLSearchParams(h.slice(1));
if((q.has("access_token")&&q.has("refresh_token"))||q.has("error_description"))location.replace("${AUTH_CALLBACK_PATH}"+h);
}catch(e){}})()`;
