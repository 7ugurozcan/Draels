# Synthetic adapter boundary and restart behavior

The offline reader hands complete normalized batch envelopes to the existing fixture replay. One pending check per runner is shared; completed checks release the slot. Hung reads are timed out and aborted, and late responses cannot overwrite recovered data. Failed transport, malformed batches, and rate limits have different states. The adapter honors a synthetic retry-after hint and does not start a polling timer or initiate a retry itself. Last known data expires independently; retries, successful empty reads, and duplicate revisions do not make that data fresh. Clock regressions are clamped within one runner. Normalized observations always use one source and explicit receipt timestamps.

No URL or real provider can be configured in this runner. Do not enable a production source by changing a boolean: an adapter needs verified publication rights and scope, authenticated server-side configuration, proven field timestamps, safe limits and shared quota coordination, and policy-specific review. Single-process coalescing is not a distributed lock. The adapter status omits provider messages, URLs and payloads. This change does not alter the site or contact a live service.

Run `npm test` for synthetic cases covering retry, invalid input, concurrent checks, expiry, duplicate handling and recovery.
