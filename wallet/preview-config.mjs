// Server-only configuration. No connection is opened here.
export function readWalletPreviewConfig(env = process.env) {
 if (env.VERCEL_ENV !== 'preview' || env.WALLET_DEMO_ENABLED !== '1') return null;
 const raw = env.WALLET_DEMO_DATABASE_URL;
 if (typeof raw !== 'string' || !raw) throw new Error('Wallet demo database configuration missing');
 let url;
 try { url = new URL(raw); } catch { throw new Error('Invalid wallet demo database configuration'); }
 if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.username || !url.password || url.pathname !== '/draels_wallet_demo' || url.searchParams.getAll('sslmode').length !== 1 || url.searchParams.get('sslmode') !== 'verify-full') throw new Error('Invalid wallet demo database configuration');
 return Object.freeze({connectionString:raw, mode:'demo'});
}
