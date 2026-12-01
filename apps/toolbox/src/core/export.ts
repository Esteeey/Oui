import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import * as XLSX from 'xlsx';
import type { ExportTable } from '@/modules/types';

/** Enregistre (web : téléchargement) ou partage (Android : feuille de partage) un fichier. */
async function deliver(name: string, mime: string, data: string | Uint8Array) {
  if (Platform.OS === 'web') {
    const blob = new Blob([data as BlobPart], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    return;
  }
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(data);
  await Sharing.shareAsync(file.uri, { mimeType: mime, dialogTitle: name });
}

const stamp = () => new Date().toISOString().slice(0, 10);

/** CSV à séparateur « ; » avec BOM : s'ouvre directement dans Excel en français. */
export function toCsv(rows: Record<string, string | number>[]): string {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  const cell = (v: unknown) => {
    const t = typeof v === 'number' ? String(v).replace('.', ',') : String(v ?? '');
    return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  return [cols.join(';'), ...rows.map((r) => cols.map((c) => cell(r[c])).join(';'))].join('\r\n');
}

export const exportCsv = (base: string, table: ExportTable) =>
  deliver(`${base}-${table.name}-${stamp()}.csv`, 'text/csv', '﻿' + toCsv(table.rows));

export function exportXlsx(base: string, tables: ExportTable[]) {
  const wb = XLSX.utils.book_new();
  for (const t of tables) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(t.rows), t.name.slice(0, 31));
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return deliver(`${base}-${stamp()}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', new Uint8Array(out));
}

export const exportJson = (data: unknown) =>
  deliver(`toolbox-sauvegarde-${stamp()}.json`, 'application/json', JSON.stringify({ app: 'toolbox', version: 1, savedAt: new Date().toISOString(), data }, null, 2));
