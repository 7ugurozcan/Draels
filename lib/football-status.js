// Server-only status adapter. Not exposed as an HTTP route.
// Caller must supply an authenticated private context and durable reservation.
async function fetchFootballStatus({reserve, privateAccessVerified, fetchImpl = fetch, env = process.env}) {
  if (privateAccessVerified !== true || typeof reserve !== 'function') return {ok:false,reason:'access_not_verified'};
  if (!env.API_FOOTBALL_KEY) return {ok:false,reason:'missing_configuration'};
  try {
    if (await reserve() !== true) return {ok:false,reason:'quota_denied'};
    const response = await fetchImpl('https://v3.football.api-sports.io/status', {
      headers:{'x-apisports-key':env.API_FOOTBALL_KEY}, redirect:'error', signal:AbortSignal.timeout(10000)
    });
    if (!response.ok) return {ok:false,reason:'upstream_http_error',status:response.status};
    const body = await response.json();
    if (Object.keys(body.errors || {}).length) return {ok:false,reason:'provider_error'};
    const subscription = body.response?.subscription;
    const requests = body.response?.requests;
    if (typeof subscription?.active !== 'boolean' || !Number.isFinite(requests?.current) || !Number.isFinite(requests?.limit_day)) return {ok:false,reason:'invalid_response'};
    return {ok:true,active:subscription.active,plan:subscription.plan,current:requests.current,limit:requests.limit_day};
  } catch { return {ok:false,reason:'request_failed'}; }
}
module.exports = {fetchFootballStatus};
