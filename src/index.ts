import { WorkerEntrypoint } from 'cloudflare:workers';

const DYNAMIC_WORKER_ID = 'dynamic-logger-v1';
const DYNAMIC_WORKER_MAIN = 'dynamic-worker.js';
const DYNAMIC_WORKER_SOURCE = `
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    console.log({
      source: 'dynamic-worker',
      workerId: env.WORKER_ID,
      method: request.method,
      path: url.pathname,
    });

    return new Response(JSON.stringify({
      ok: true,
      message: 'Hello from the dynamic worker',
      workerId: env.WORKER_ID,
      path: url.pathname,
    }), {
      headers: {
        'content-type': 'application/json',
      },
    });
  },
};
`;

export class DynamicWorkerTail extends WorkerEntrypoint<Env, { workerId: string }> {
	async tail(events: TraceItem[]): Promise<void> {
		for (const event of events) {
			for (const log of event.logs) {
				console.log({
					source: 'dynamic-worker-tail',
					workerId: this.ctx.props.workerId,
					level: log.level,
					message: log.message,
				});
			}
		}
	}
}

function createDynamicWorkerCode(ctx: ExecutionContext<{ workerId: string } | unknown>): WorkerLoaderWorkerCode {
	return {
		compatibilityDate: '2026-03-01',
		mainModule: DYNAMIC_WORKER_MAIN,
		modules: {
			[DYNAMIC_WORKER_MAIN]: DYNAMIC_WORKER_SOURCE,
		},
		env: {
			WORKER_ID: DYNAMIC_WORKER_ID,
		},
		globalOutbound: null,
		tails: [ctx.exports.DynamicWorkerTail({ props: { workerId: DYNAMIC_WORKER_ID } })],
	};
}

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const worker = env.LOADER.get(DYNAMIC_WORKER_ID, () => createDynamicWorkerCode(ctx));

		return worker.getEntrypoint().fetch(request);
	},
} satisfies ExportedHandler<Env>;
