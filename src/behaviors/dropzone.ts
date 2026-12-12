import type { NtDisposable } from '../types/index.js';
import { ntCreateId } from './ids.js';

export type NtFileRejectionReason = 'type' | 'size' | 'count';

export interface NtFileRejection {
  readonly file: File;
  readonly reason: NtFileRejectionReason;
}

export interface NtFileValidationRules {
  /** The input's `accept` syntax: extensions (.pdf), MIME types (image/png) and wildcards (image/*). */
  accept?: string | undefined;
  /** Largest allowed file, in bytes. */
  maxSize?: number | undefined;
  /** Largest allowed number of files, counting `existing`. */
  maxFiles?: number | undefined;
  /** Files already selected, for the count rule. */
  existing?: number;
}

export interface NtFileValidationResult {
  readonly accepted: File[];
  readonly rejected: NtFileRejection[];
}

/** True when `file` matches an `accept` list (an empty list accepts everything). */
export function ntFileMatchesAccept(file: Pick<File, 'name' | 'type'>, accept: string | undefined): boolean {
  const tokens = (accept ?? '').split(',').map((token) => token.trim().toLocaleLowerCase()).filter(Boolean);
  if (tokens.length === 0) return true;
  const name = file.name.toLocaleLowerCase();
  const type = file.type.toLocaleLowerCase();
  return tokens.some((token) => {
    if (token.startsWith('.')) return name.endsWith(token);
    if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1));
    return type === token;
  });
}

/** Splits files into accepted and rejected, in order, applying type, size and count rules. */
export function ntValidateFiles(files: readonly File[], rules: NtFileValidationRules = {}): NtFileValidationResult {
  const accepted: File[] = [];
  const rejected: NtFileRejection[] = [];
  let count = rules.existing ?? 0;
  for (const file of files) {
    if (!ntFileMatchesAccept(file, rules.accept)) rejected.push({ file, reason: 'type' });
    else if (rules.maxSize !== undefined && file.size > rules.maxSize) rejected.push({ file, reason: 'size' });
    else if (rules.maxFiles !== undefined && count >= rules.maxFiles) rejected.push({ file, reason: 'count' });
    else {
      accepted.push(file);
      count += 1;
    }
  }
  return { accepted, rejected };
}

/** Human-readable size in binary units: 512 B, 1.5 KB, 5 MB. */
export function ntFormatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const rounded = unit === 0 || value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${rounded} ${units[unit]}`;
}

export interface NtDropzoneLabels {
  readonly remove: (name: string) => string;
  readonly removeText: string;
  readonly added: (count: number) => string;
  readonly removed: (name: string) => string;
  readonly rejectedType: (name: string) => string;
  readonly rejectedSize: (name: string, max: string) => string;
  readonly rejectedCount: (max: number) => string;
}

export const NT_DROPZONE_DEFAULT_LABELS: NtDropzoneLabels = {
  remove: (name) => `Remove ${name}`,
  removeText: 'Remove',
  added: (count) => (count === 1 ? '1 file added' : `${count} files added`),
  removed: (name) => `${name} removed`,
  rejectedType: (name) => `${name} is not an accepted file type`,
  rejectedSize: (name, max) => `${name} is larger than ${max}`,
  rejectedCount: (max) => (max === 1 ? 'Only 1 file can be added' : `Only ${max} files can be added`),
};

export interface NtDropzoneOptions {
  /** Element with class `nt-dropzone` that wraps the input, surface and list. */
  root: HTMLElement;
  /** The native `<input type="file">`; the zone's label should reference it. */
  input: HTMLInputElement;
  /** `<ul class="nt-file-list">` for the selected files. Created when omitted. */
  list?: HTMLElement | null;
  /** Largest allowed file, in bytes. */
  maxSize?: number;
  /** Largest allowed number of files. Default: unlimited when `multiple`, otherwise 1. */
  maxFiles?: number;
  labels?: Partial<NtDropzoneLabels>;
  onChange?: (files: readonly File[]) => void;
  onReject?: (rejections: readonly NtFileRejection[]) => void;
}

export interface NtDropzoneController extends NtDisposable {
  readonly input: HTMLInputElement;
  readonly files: readonly File[];
  /** Validates and adds files, as if they were chosen or dropped. */
  add(files: readonly File[]): void;
  remove(index: number): void;
  clear(): void;
  /** Marks the zone busy (an upload in progress). Pointer and keyboard picking pause. */
  setLoading(loading: boolean): void;
}

/**
 * File picker with drag and drop. The native input stays the source of
 * truth: it keeps `input.files` in sync with the visible list, so form
 * submission works without JavaScript on the server side. Type, size and
 * count rules are checked here for feedback; the server must check again.
 */
export function ntCreateDropzone(options: NtDropzoneOptions): NtDropzoneController {
  const { root, input, onChange, onReject } = options;
  const labels: NtDropzoneLabels = { ...NT_DROPZONE_DEFAULT_LABELS, ...options.labels };
  const ownerDocument = root.ownerDocument;
  const multiple = input.multiple;
  const maxFiles = options.maxFiles ?? (multiple ? undefined : 1);

  const list = options.list ?? ownerDocument.createElement('ul');
  if (!options.list) {
    list.className = 'nt-file-list';
    root.append(list);
  }
  const error = ownerDocument.createElement('p');
  error.className = 'nt-field__error';
  error.id = ntCreateId('nt-dropzone-error');
  error.setAttribute('role', 'alert');
  error.hidden = true;
  list.after(error);

  const status = ownerDocument.createElement('div');
  status.className = 'nt-combobox__status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  root.append(status);

  let files: File[] = [];
  let depth = 0;

  function announce(text: string): void {
    status.textContent = '';
    queueMicrotask(() => {
      status.textContent = text;
    });
  }

  function syncInput(): void {
    try {
      const transfer = new DataTransfer();
      for (const file of files) transfer.items.add(file);
      input.files = transfer.files;
    } catch {
      // DataTransfer is unavailable in this environment: the input keeps the browser's own selection.
    }
  }

  function renderList(): void {
    list.replaceChildren();
    files.forEach((file, index) => {
      const item = ownerDocument.createElement('li');
      item.className = 'nt-file-list__item';
      const name = ownerDocument.createElement('span');
      name.className = 'nt-file-list__name';
      name.textContent = file.name;
      name.title = file.name;
      const size = ownerDocument.createElement('span');
      size.className = 'nt-file-list__size';
      size.textContent = ntFormatFileSize(file.size);
      const remove = ownerDocument.createElement('button');
      remove.type = 'button';
      remove.className = 'nt-file-list__remove';
      remove.dataset.ntFileIndex = String(index);
      remove.setAttribute('aria-label', labels.remove(file.name));
      remove.textContent = labels.removeText;
      item.append(name, size, remove);
      list.append(item);
    });
  }

  function showErrors(messages: string[]): void {
    const invalid = messages.length > 0;
    error.hidden = !invalid;
    error.textContent = messages.join('. ');
    root.classList.toggle('nt-dropzone--invalid', invalid);
    if (invalid) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', error.id);
    } else {
      input.removeAttribute('aria-invalid');
      if (input.getAttribute('aria-describedby') === error.id) input.removeAttribute('aria-describedby');
    }
  }

  function describe(rejections: readonly NtFileRejection[]): string[] {
    const messages: string[] = [];
    let countReported = false;
    for (const { file, reason } of rejections) {
      if (reason === 'type') messages.push(labels.rejectedType(file.name));
      else if (reason === 'size') messages.push(labels.rejectedSize(file.name, ntFormatFileSize(options.maxSize ?? 0)));
      else if (!countReported && maxFiles !== undefined) {
        messages.push(labels.rejectedCount(maxFiles));
        countReported = true;
      }
    }
    return messages;
  }

  function add(incoming: readonly File[]): void {
    if (incoming.length === 0) return;
    const base = multiple ? files : [];
    const { accepted, rejected } = ntValidateFiles(incoming, {
      accept: input.accept,
      maxSize: options.maxSize,
      maxFiles,
      existing: base.length,
    });
    showErrors(describe(rejected));
    if (rejected.length > 0) onReject?.(rejected);
    if (accepted.length === 0) {
      syncInput();
      return;
    }
    files = [...base, ...accepted];
    syncInput();
    renderList();
    announce(labels.added(accepted.length));
    onChange?.(files);
  }

  function remove(index: number): void {
    const [gone] = files.splice(index, 1);
    if (!gone) return;
    syncInput();
    renderList();
    showErrors([]);
    announce(labels.removed(gone.name));
    onChange?.(files);
    // Keep keyboard users in the zone: focus the next remove button, else the input.
    const next = list.querySelectorAll<HTMLElement>('.nt-file-list__remove')[Math.min(index, files.length - 1)];
    (next ?? input).focus({ preventScroll: true });
  }

  const isBlocked = () => input.disabled || root.dataset.state === 'loading';

  const handleChange = () => {
    const picked = Array.from(input.files ?? []);
    // The native selection replaces itself on every pick; merge it through add().
    if (multiple) {
      const previous = files;
      files = [];
      add([...previous, ...picked]);
    } else {
      add(picked);
    }
  };

  const handleDragEnter = (event: DragEvent) => {
    if (isBlocked() || !event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    depth += 1;
    root.dataset.state = 'dragover';
  };

  const handleDragOver = (event: DragEvent) => {
    if (isBlocked() || !event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = () => {
    depth = Math.max(0, depth - 1);
    if (depth === 0 && root.dataset.state === 'dragover') delete root.dataset.state;
  };

  const handleDrop = (event: DragEvent) => {
    if (isBlocked()) return;
    event.preventDefault();
    depth = 0;
    delete root.dataset.state;
    add(Array.from(event.dataTransfer?.files ?? []));
  };

  const handleListClick = (event: MouseEvent) => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('.nt-file-list__remove') : null;
    if (!button || isBlocked()) return;
    remove(Number(button.dataset.ntFileIndex));
  };

  input.addEventListener('change', handleChange);
  root.addEventListener('dragenter', handleDragEnter);
  root.addEventListener('dragover', handleDragOver);
  root.addEventListener('dragleave', handleDragLeave);
  root.addEventListener('drop', handleDrop);
  list.addEventListener('click', handleListClick);

  return {
    input,
    get files() {
      return files;
    },
    add,
    remove,
    clear() {
      files = [];
      syncInput();
      renderList();
      showErrors([]);
      onChange?.(files);
    },
    setLoading(loading) {
      if (loading) {
        root.dataset.state = 'loading';
        root.setAttribute('aria-busy', 'true');
      } else {
        delete root.dataset.state;
        root.removeAttribute('aria-busy');
      }
    },
    destroy() {
      input.removeEventListener('change', handleChange);
      root.removeEventListener('dragenter', handleDragEnter);
      root.removeEventListener('dragover', handleDragOver);
      root.removeEventListener('dragleave', handleDragLeave);
      root.removeEventListener('drop', handleDrop);
      list.removeEventListener('click', handleListClick);
      error.remove();
      status.remove();
      delete root.dataset.state;
    },
  };
}
