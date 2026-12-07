// Fail closed when branch metadata is missing or unrelated.
export function walletPreviewEnabled(env=process.env){
 return env.VERCEL_ENV==='preview'&&env.VERCEL_GIT_COMMIT_REF==='feat/account-wallet-demo'&&env.WALLET_DEMO_ENABLED==='1';
}
