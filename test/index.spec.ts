import { env, createExecutionContext, waitOnExecutionContext, SELF } from 'cloudflare:test';
import { describe, it, expect } from 'vitest';
import worker from '../src/index';

// For now, you'll need to do something like this to get a correctly-typed
// `Request` to pass to `worker.fetch()`.
const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

describe('Hello World worker', () => {
	it('responds from the dynamic worker (unit style)', async () => {
		const request = new IncomingRequest('http://example.com/dynamic-log');
		// Create an empty context to pass to `worker.fetch()`.
		const ctx = createExecutionContext();
		const response = await worker.fetch(request, env, ctx);
		// Wait for all `Promise`s passed to `ctx.waitUntil()` to settle before running test assertions
		await waitOnExecutionContext(ctx);
		expect(await response.json()).toEqual({
			ok: true,
			message: 'Hello from the dynamic worker',
			path: '/dynamic-log',
			workerId: 'dynamic-logger-v1',
		});
	});

	it('responds from the dynamic worker (integration style)', async () => {
		const response = await SELF.fetch('https://example.com/integration-log');
		expect(await response.json()).toEqual({
			ok: true,
			message: 'Hello from the dynamic worker',
			path: '/integration-log',
			workerId: 'dynamic-logger-v1',
		});
	});
});
