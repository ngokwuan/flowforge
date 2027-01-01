import {
  topologicalOrder,
  type WorkflowEdge,
  type WorkflowNode,
} from '@flowforge/shared';
import {
  getNodeDefinition,
  NodeExecutionError,
  type NodeDefinition,
} from '@flowforge/node-sdk';
import { resolveTemplates, TemplateError } from './templates';
import type {
  ClaimedExecution,
  EngineLogger,
  ExecutionStore,
  FinalStatus,
  RunOutcome,
} from './types';

export interface RunOptions {
  store: ExecutionStore;
  /** Abort to cancel the run: running nodes see the signal, the rest are skipped. */
  signal?: AbortSignal;
  /** How many independent nodes may run at the same time. Default 4. */
  maxParallelism?: number;
  /** Largest serialized output a node may produce. Default 1,000,000 bytes. */
  maxOutputBytes?: number;
  /** Maximum retries on retryable NodeExecutionError. Default 2. */
  maxRetries?: number;
  /** Base delay (ms) for exponential backoff between retries. Default 250. */
  retryBaseDelayMs?: number;
  /** Per-attempt node timeout in ms. Default 60,000. */
  stepTimeoutMs?: number;
  /** Replaceable for tests. Defaults to the node-sdk registry. */
  resolveNode?: (type: string) => NodeDefinition | undefined;
  logger?: EngineLogger;
}

type StepOutcome = 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'SKIPPED';

function sleepAbortable(ms: number, signal: AbortSignal): Promise<boolean> {
  if (ms <= 0) return Promise.resolve(!signal.aborted);
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve(false);
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      resolve(false);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve(true);
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function inferHandleFromPriorOutput(
  node: WorkflowNode | undefined,
  output: unknown,
): string | undefined {
  if (
    node?.type === 'logic.if' &&
    output !== null &&
    typeof output === 'object' &&
    typeof (output as { result?: unknown }).result === 'boolean'
  ) {
    return (output as { result: boolean }).result ? 'true' : 'false';
  }
  return undefined;
}

/**
 * Runs one execution to the end (or resumes a failed one from succeeded steps).
 * Only the worker that wins `store.claim` runs it, so a job delivered twice
 * cannot run a workflow twice.
 */
export async function runExecution(
  executionId: string,
  options: RunOptions,
): Promise<RunOutcome> {
  const { store, logger } = options;

  const execution = await store.claim(executionId);
  if (!execution) return 'NOT_CLAIMED';

  try {
    return await run(execution, options);
  } catch (error) {
    logger?.error(`Execution ${executionId} crashed`, error);
    await store
      .finish(executionId, 'FAILED', 'Lỗi nội bộ khi chạy workflow')
      .catch(() => undefined);
    throw error;
  }
}

async function run(
  execution: ClaimedExecution,
  options: RunOptions,
): Promise<FinalStatus> {
  const { store, logger } = options;
  const signal = options.signal ?? new AbortController().signal;
  const resolveNode = options.resolveNode ?? getNodeDefinition;
  const maxParallelism = Math.max(1, options.maxParallelism ?? 4);
  const maxOutputBytes = options.maxOutputBytes ?? 1_000_000;
  const maxRetries = Math.max(0, options.maxRetries ?? 2);
  const retryBaseDelayMs = Math.max(0, options.retryBaseDelayMs ?? 250);
  const stepTimeoutMs = Math.max(100, options.stepTimeoutMs ?? 60_000);

  const { id, definition } = execution;
  const nodes = definition.nodes;
  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  if (topologicalOrder(definition) === null) {
    await store.finish(id, 'FAILED', 'Workflow có vòng lặp');
    return 'FAILED';
  }
  await store.initSteps(
    id,
    nodes.map((node) => ({ id: node.id, type: node.type })),
  );

  const incoming = new Map<string, WorkflowEdge[]>(
    nodes.map((node) => [node.id, []]),
  );
  for (const edge of definition.edges) incoming.get(edge.target)?.push(edge);

  const state = new Map<string, 'SUCCESS' | 'FAILED' | 'SKIPPED'>();
  const results = new Map<string, { output: unknown; handle?: string }>();

  // Pre-seed already-succeeded steps when resuming a failed execution.
  for (const prior of execution.priorSteps ?? []) {
    if (prior.status === 'SUCCESS' && nodeById.has(prior.nodeId)) {
      state.set(prior.nodeId, 'SUCCESS');
      results.set(prior.nodeId, {
        output: prior.output ?? null,
        handle: inferHandleFromPriorOutput(nodeById.get(prior.nodeId), prior.output),
      });
    }
  }

  const triggerInput = execution.input ?? {};
  let failure: string | undefined;
  let cancelled = false;

  const isActive = (edge: WorkflowEdge) =>
    state.get(edge.source) === 'SUCCESS' &&
    (edge.sourceHandle === undefined ||
      edge.sourceHandle === (results.get(edge.source)?.handle ?? 'default'));

  async function processNode(node: WorkflowNode): Promise<StepOutcome> {
    const edges = incoming.get(node.id) ?? [];
    const isRoot = edges.length === 0;
    const active = edges.filter(isActive);

    if (!isRoot && active.length === 0) {
      state.set(node.id, 'SKIPPED');
      await store.finishStep(id, node.id, { status: 'SKIPPED', attempt: 0 });
      return 'SKIPPED';
    }

    const parents = [...new Set(active.map((edge) => edge.source))];
    const input = isRoot
      ? triggerInput
      : parents.length === 1
        ? results.get(parents[0])?.output
        : Object.fromEntries(
            parents.map((parent) => [parent, results.get(parent)?.output]),
          );

    await store.startStep(id, node.id, input);

    const fail = async (
      message: string,
      wasCancelled = false,
      attempt = 1,
    ): Promise<StepOutcome> => {
      state.set(node.id, 'FAILED');
      await store.finishStep(id, node.id, {
        status: 'FAILED',
        error: message,
        attempt,
      });
      if (wasCancelled) return 'CANCELLED';
      failure ??= `${node.name}: ${message}`;
      return 'FAILED';
    };

    const definitionOfNode = resolveNode(node.type);
    if (!definitionOfNode)
      return fail(`Loại node "${node.type}" không tồn tại`);

    let resolved: unknown;
    try {
      const scope = {
        trigger: triggerInput,
        steps: Object.fromEntries(
          [...results].map(([stepId, r]) => [stepId, { output: r.output }]),
        ),
      };
      resolved = resolveTemplates(node.config, scope);
    } catch (error) {
      if (error instanceof TemplateError) return fail(error.message);
      throw error;
    }

    const parsed = definitionOfNode.configSchema.safeParse(resolved);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const where = issue.path.join('.');
      return fail(
        `Cấu hình không hợp lệ${where ? ` (${where})` : ''}: ${issue.message}`,
      );
    }

    let result;
    let finalAttempt = 1;
    for (let attempt = 1; attempt <= maxRetries + 1; attempt += 1) {
      finalAttempt = attempt;
      const timeoutSignal = AbortSignal.timeout(stepTimeoutMs);
      const stepSignal = AbortSignal.any([signal, timeoutSignal]);
      try {
        result = await definitionOfNode.execute({
          config: parsed.data,
          input,
          signal: stepSignal,
        });
        break;
      } catch (error) {
        if (signal.aborted) return fail('Bước đã bị hủy', true, attempt);

        if (error instanceof NodeExecutionError) {
          if (error.retryable && attempt <= maxRetries) {
            const delay = retryBaseDelayMs * 2 ** (attempt - 1);
            const ok = await sleepAbortable(delay, signal);
            if (!ok) return fail('Bước đã bị hủy', true, attempt);
            continue;
          }
          return fail(error.message, false, attempt);
        }

        if (timeoutSignal.aborted) {
          if (attempt <= maxRetries) {
            const delay = retryBaseDelayMs * 2 ** (attempt - 1);
            const ok = await sleepAbortable(delay, signal);
            if (!ok) return fail('Bước đã bị hủy', true, attempt);
            continue;
          }
          return fail(`Hết thời gian chờ sau ${stepTimeoutMs} ms`, false, attempt);
        }

        logger?.error(`Node ${node.id} (${node.type}) crashed`, error);
        return fail('Node gặp lỗi không xác định', false, attempt);
      }
    }

    if (!result) return fail('Node không trả về kết quả', false, finalAttempt);

    const { handle } = result;
    if (handle !== undefined && !definitionOfNode.handles.includes(handle)) {
      return fail(`Node trả về nhánh không hợp lệ "${handle}"`, false, finalAttempt);
    }

    const output = result.output ?? null;
    let size: number;
    try {
      size = new TextEncoder().encode(JSON.stringify(output)).length;
    } catch {
      return fail('Đầu ra của node không thể lưu lại', false, finalAttempt);
    }
    if (size > maxOutputBytes) {
      return fail(
        `Đầu ra của node vượt quá giới hạn ${maxOutputBytes} byte`,
        false,
        finalAttempt,
      );
    }

    results.set(node.id, { output, handle });
    state.set(node.id, 'SUCCESS');
    await store.finishStep(id, node.id, {
      status: 'SUCCESS',
      output,
      attempt: finalAttempt,
    });
    return 'SUCCESS';
  }

  while (state.size < nodes.length) {
    if (signal.aborted) {
      cancelled = true;
      break;
    }
    if (failure) break;

    const ready = nodes.filter(
      (node) =>
        !state.has(node.id) &&
        (incoming.get(node.id) ?? []).every((edge) => state.has(edge.source)),
    );
    if (ready.length === 0) {
      failure = 'Không xác định được thứ tự chạy của workflow';
      break;
    }

    for (let start = 0; start < ready.length; start += maxParallelism) {
      const batch = ready.slice(start, start + maxParallelism);
      const outcomes = await Promise.all(batch.map(processNode));
      if (outcomes.includes('CANCELLED')) cancelled = true;
      if (cancelled || failure) break;
    }
  }

  for (const node of nodes) {
    if (!state.has(node.id)) {
      state.set(node.id, 'SKIPPED');
      await store.finishStep(id, node.id, { status: 'SKIPPED', attempt: 0 });
    }
  }

  const status: FinalStatus = cancelled
    ? 'CANCELLED'
    : failure
      ? 'FAILED'
      : 'SUCCESS';
  await store.finish(
    id,
    status,
    status === 'FAILED'
      ? failure
      : status === 'CANCELLED'
        ? 'Lần chạy đã bị hủy'
        : undefined,
  );
  return status;
}
