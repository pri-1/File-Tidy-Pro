
import React from 'react';

export const CATEGORY_MAP: Record<string, string> = {
  '.py': 'Python files',
  '.jpg': 'Image files',
  '.png': 'Image files',
  '.git': 'Image files', // Following the provided script's logic
  '.gif': 'Image files',
  '.xls': 'Excel files',
  '.xlsx': 'Excel files',
  '.xltx': 'Excel files',
  '.csv': 'Excel files',
  '.xlsm': 'Excel files',
};

export const COLORS: Record<string, string> = {
  'Python files': 'bg-blue-100 text-blue-700 border-blue-200',
  'Image files': 'bg-purple-100 text-purple-700 border-purple-200',
  'Excel files': 'bg-green-100 text-green-700 border-green-200',
  'Other files': 'bg-gray-100 text-gray-700 border-gray-200',
};

export const MOCK_FILES: string[] = [
  'script_v1.py',
  'holiday_photo.jpg',
  'logo_final.png',
  'data_2023.csv',
  'q3_report.xlsx',
  'readme.txt',
  'setup.py',
  'profile_pic.png',
  'inventory.xlsm',
  'notes.doc',
  'archive.zip',
  'app_logic.py',
  'style.css'
];
