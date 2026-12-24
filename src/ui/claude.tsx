import type { Studio } from '../doc/studio.ts';
export function ClaudePanel({ s }: { s: Studio }) {
  return (
    <div class="chat">
      <p class="empty">…</p>
    </div>
  );
}
