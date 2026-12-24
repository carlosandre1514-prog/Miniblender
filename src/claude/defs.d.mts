export interface ToolSpec {
  name: string;
  title: string;
  description: string;
  inputSchema: any;
  annotations?: Record<string, boolean>;
}
export function toolDefs(raw: any[], where?: 'app' | 'mcp'): ToolSpec[];
export function check(schema: any, v: unknown, at?: string): string[];
export const NAME: string;
export const INSTRUCTIONS: string;
