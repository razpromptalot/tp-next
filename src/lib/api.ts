import { chatPlanResponseSchema } from '../shared/schema';
import type { ChatPlanRequest } from '../shared/types';

export async function sendChatPlan(request: ChatPlanRequest) {
  const response = await fetch('/api/chat-plan', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error ?? `Request failed with status ${response.status}`);
  }

  return chatPlanResponseSchema.parse(await response.json());
}

