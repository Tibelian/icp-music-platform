export type UiStateAction =
  | { kind: 'link'; label: string; route: string; style?: 'primary' | 'ghost' }
  | { kind: 'retry'; label: string; style?: 'primary' | 'ghost' };

export type UiState =
  | { kind: 'loading'; message: string }
  | { kind: 'empty'; title: string; message: string; actions?: UiStateAction[] }
  | { kind: 'error'; title: string; message: string; actions?: UiStateAction[] }
  | {
      kind: 'not-found';
      title: string;
      message: string;
      badge?: string;
      actions?: UiStateAction[];
    }
  | { kind: 'denied'; title: string; message: string; actions?: UiStateAction[] };
