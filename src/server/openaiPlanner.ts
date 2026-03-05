import { chatPlanResponseSchema } from '../shared/schema';
import type { ChatPlanResponse, ProjectPlan } from '../shared/types';

const SYSTEM_PROMPT = [
  'You are a planner for international construction takt scheduling.',
  'Return JSON only.',
  'Keep project, stage and activity structure valid.',
  'Always preserve or improve hourly precision.',
  'Respect timezone-aware scheduling and keep ISO UTC timestamps.',
].join(' ');

const RESPONSE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    reply: { type: 'string' },
    mode: { type: 'string', enum: ['openai'] },
    project: {
      type: 'object',
      additionalProperties: false,
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        description: { type: 'string' },
        timezone: { type: 'string' },
        locale: { type: 'string', enum: ['sv-SE', 'en-US'] },
        createdAt: { type: 'string' },
        updatedAt: { type: 'string' },
        stages: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              activities: { type: 'array' },
            },
            required: ['id', 'name', 'activities'],
          },
        },
      },
      required: ['id', 'name', 'description', 'timezone', 'locale', 'createdAt', 'updatedAt', 'stages'],
    },
  },
  required: ['reply', 'mode', 'project'],
};

export async function runOpenAIPlanner(message: string, project: ProjectPlan): Promise<ChatPlanResponse | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return null;
  }

  const model = process.env.OPENAI_MODEL || 'gpt-5';
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      input: [
        {
          role: 'system',
          content: [{ type: 'input_text', text: SYSTEM_PROMPT }],
        },
        {
          role: 'user',
          content: [
            {
              type: 'input_text',
              text: JSON.stringify({ message, project }),
            },
          ],
        },
      ],
      text: {
        format: {
          type: 'json_schema',
          name: 'chat_plan_response',
          schema: RESPONSE_SCHEMA,
          strict: true,
        },
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI response failed with status ${response.status}`);
  }

  const payload = (await response.json()) as { output_text?: unknown };
  const content = payload.output_text;
  if (typeof content !== 'string') {
    throw new Error('OpenAI response did not include output_text');
  }

  const parsed = chatPlanResponseSchema.parse(JSON.parse(content));
  return {
    ...parsed,
    mode: 'openai',
  };
}
