import { createContext, runInContext } from 'node:vm';
import { z } from 'zod';
import { defineNode, NodeExecutionError } from '../types';

const configSchema = z.object({
  code: z
    .string()
    .default('// input contains upstream data\nreturn { processed: true, input };'),
  timeoutMs: z.number().int().min(100).max(10_000).default(2000),
});

export const codeJavascriptNode = defineNode({
  type: 'code.javascript',
  name: 'JavaScript Code',
  category: 'logic',
  description: 'Executes custom JavaScript code in an isolated sandbox.',
  configSchema,
  handles: ['default'],
  async execute({ config, input, signal }) {
    if (signal.aborted) {
      throw new NodeExecutionError('Bước đã bị hủy');
    }

    // Prepare sandbox
    const sandbox = {
      input,
      console: {
        log: () => {},
        error: () => {},
        warn: () => {},
      },
      JSON,
      Math,
      Date,
      Buffer: undefined,
      process: undefined,
      require: undefined,
    };

    const context = createContext(sandbox);

    // Wrap user code in a function to support return statements
    const wrappedCode = `(function() {
      ${config.code}
    })()`;

    try {
      const result = runInContext(wrappedCode, context, {
        timeout: config.timeoutMs,
        displayErrors: true,
      });

      return { output: result ?? {} };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      throw new NodeExecutionError(`Lỗi thực thi JavaScript: ${message}`, {
        retryable: false,
      });
    }
  },
});
