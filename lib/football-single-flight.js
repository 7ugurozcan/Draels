// Process-local request coalescing only; not a distributed quota or cache.
function createSingleFlight() {
  const pending = new Map();
  return function run(key, load) {
    if (typeof key !== 'string' || !key || typeof load !== 'function') throw new TypeError('Invalid request');
    if (pending.has(key)) return pending.get(key);
    const task = Promise.resolve().then(load).finally(() => pending.delete(key));
    pending.set(key, task);
    return task;
  };
}
module.exports = {createSingleFlight};
