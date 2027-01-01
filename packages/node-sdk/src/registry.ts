import { z } from 'zod';
import { aiRunNode } from './nodes/ai-run';
import { codeJavascriptNode } from './nodes/code-javascript';
import { emailSendNode } from './nodes/email-send';
import { httpRequestNode } from './nodes/http-request';
import { logicIfNode } from './nodes/logic-if';
import { logicTransformNode } from './nodes/logic-transform';
import { telegramSendNode } from './nodes/telegram-send';
import { triggerCronNode } from './nodes/trigger-cron';
import { triggerManualNode } from './nodes/trigger-manual';
import { triggerWebhookNode } from './nodes/trigger-webhook';
import type { NodeDefinition } from './types';

// Adding a node type means adding one file under nodes/ and one line here.
const definitions: NodeDefinition[] = [
  triggerManualNode,
  triggerCronNode,
  triggerWebhookNode,
  logicIfNode,
  logicTransformNode,
  httpRequestNode,
  codeJavascriptNode,
  telegramSendNode,
  emailSendNode,
  aiRunNode,
];

const byType = new Map(
  definitions.map((definition) => [definition.type, definition]),
);

export const getNodeDefinition = (type: string) => byType.get(type);

/** Metadata for the editor: it builds each node's form from `configSchema`. */
export function listNodeTypes() {
  return definitions.map((definition) => ({
    type: definition.type,
    name: definition.name,
    category: definition.category,
    description: definition.description,
    handles: [...definition.handles],
    configSchema: z.toJSONSchema(definition.configSchema, { io: 'input' }),
  }));
}
