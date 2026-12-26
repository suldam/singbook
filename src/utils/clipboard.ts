import type { RequestFormat, Song } from '../types/songbook';

export function formatRequestText(song: Song, format: RequestFormat): string {
  return format.template
    .replace(/\{title\}/g, song.title)
    .replace(/\{artist\}/g, song.artist)
    .replace(/\{key\}/g, song.key ?? '원키');
}

export function formatCopyToast(template: string, song: Song, copiedText: string): string {
  return template
    .replace(/\{title\}/g, song.title)
    .replace(/\{artist\}/g, song.artist)
    .replace(/\{text\}/g, copiedText);
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
