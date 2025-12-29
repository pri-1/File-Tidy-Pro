
export interface FileObject {
  id: string;
  name: string;
  extension: string;
  size: number;
  type: string;
  status: 'pending' | 'organizing' | 'organized';
  targetFolder?: string;
}

export interface FolderGroup {
  name: string;
  files: FileObject[];
  color: string;
  icon: string;
}

export enum FileCategory {
  PYTHON = 'Python files',
  IMAGE = 'Image files',
  EXCEL = 'Excel files',
  OTHER = 'Other files'
}
