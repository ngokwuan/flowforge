import { z } from 'zod';
import { defineNode } from '../types';

const configSchema = z.object({
  pickPath: z.string().trim().max(200).optional(),
  mappings: z.record(z.string(), z.unknown()).default({}),
  keepInput: z.boolean().default(false),
});

function pickByPath(source: unknown, path: string): unknown {
  const parts = path.match(/[^.[\]]+/g);
  if (!parts) return source;
  let current: unknown = source;
  for (const part of parts) {
    if (
      current === null ||
      typeof current !== 'object' ||
      !Object.hasOwn(current, part)
    ) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

export const logicTransformNode = defineNode({
  type: 'logic.transform',
  name: 'Transform Data',
  category: 'logic',
  description: 'Maps, extracts, and reshapes JSON data from upstream steps.',
  configSchema,
  handles: ['default'],
  async execute({ config, input }) {
    const picked = config.pickPath ? pickByPath(input, config.pickPath) : undefined;
    const base =
      config.keepInput &&
      typeof input === 'object' &&
      input !== null &&
      !Array.isArray(input)
        ? { ...(input as Record<string, unknown>) }
        : {};

    const output: Record<string, unknown> = {
      ...base,
      ...config.mappings,
      ...(config.pickPath ? { extracted: picked ?? null } : {}),
    };

    return { output };
  },
});
