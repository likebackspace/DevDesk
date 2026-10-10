import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';

export type AIMessageInput = { role: 'system' | 'user' | 'assistant'; content: string };

export interface AIProvider {
  name: string;
  configured: boolean;
  chat(messages: AIMessageInput[], options?: { temperature?: number }): Promise<string>;
}

class MockAIProvider implements AIProvider {
  name = 'mock';
  configured = true;

  async chat(messages: AIMessageInput[]) {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
    return [
      '**AI-generated response (mock provider)**',
      '',
      'No external AI API key is configured, so DevDesk is using the development mock provider.',
      '',
      'Based on your request:',
      `> ${lastUser.slice(0, 400) || 'No prompt provided'}`,
      '',
      'Suggested next steps:',
      '1. Break the problem into smaller verifiable units.',
      '2. Write a failing test or minimal reproduction.',
      '3. Implement the smallest change that satisfies the requirement.',
      '4. Document assumptions — I am not certain without full project context.',
      '',
      '_Set `AI_API_KEY` and `AI_PROVIDER=openai` to use a real model._',
    ].join('\n');
  }
}

class OpenAICompatibleProvider implements AIProvider {
  name = 'openai-compatible';
  configured: boolean;

  constructor(
    private apiKey: string,
    private baseUrl: string,
    private model: string,
  ) {
    this.configured = Boolean(apiKey);
  }

  async chat(messages: AIMessageInput[], options?: { temperature?: number }) {
    if (!this.apiKey) {
      return new MockAIProvider().chat(messages);
    }
    const response = await fetch(`${this.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        temperature: options?.temperature ?? 0.3,
      }),
    });
    if (!response.ok) {
      const text = await response.text();
      logger.error('AI provider request failed', { status: response.status, text: text.slice(0, 300) });
      throw new Error('AI provider request failed');
    }
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content?.trim() || 'No response generated.';
  }
}

export function getAIProvider(): AIProvider {
  if (env.AI_PROVIDER === 'mock' || !env.AI_API_KEY) {
    return new MockAIProvider();
  }
  return new OpenAICompatibleProvider(
    env.AI_API_KEY,
    env.AI_BASE_URL || 'https://api.openai.com/v1',
    env.AI_MODEL,
  );
}
