import { Expert, ExpertApiResponse } from '../types/expert';
import { EXPERTS_API_URL, isValidHttpUrl } from './expertUtils';

export const DEFAULT_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1yHcqM8aA8pFOzwonGujBCAJOBP_vs-KpK_3rotKfM20/edit';

export const DEFAULT_API_URL = EXPERTS_API_URL;

const CONFIG_STORAGE_KEY = 'ubu_expert_sheet_config_v1';
const OVERRIDES_STORAGE_KEY = 'ubu_expert_local_overrides_v1';

export interface SheetConfig {
  sheetUrl: string;
  apiUrl: string;
}

export interface LocalExpertOverrides {
  created: Expert[];
  updated: Record<string, Expert>;
  deleted: string[];
}

export interface MutationSyncResult {
  synced: boolean;
  expert?: Expert;
  errorMessage?: string;
}

export function createEmptyOverrides(): LocalExpertOverrides {
  return {
    created: [],
    updated: {},
    deleted: [],
  };
}

export function loadSheetConfig(): SheetConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) {
      return { sheetUrl: DEFAULT_SHEET_URL, apiUrl: DEFAULT_API_URL };
    }
    const parsed = JSON.parse(raw) as Partial<SheetConfig>;
    return {
      sheetUrl: isValidHttpUrl(parsed.sheetUrl) ? parsed.sheetUrl!.trim() : DEFAULT_SHEET_URL,
      apiUrl: isValidHttpUrl(parsed.apiUrl) ? parsed.apiUrl!.trim() : DEFAULT_API_URL,
    };
  } catch {
    return { sheetUrl: DEFAULT_SHEET_URL, apiUrl: DEFAULT_API_URL };
  }
}

export function saveSheetConfig(config: SheetConfig): void {
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore quota errors
  }
}

function getAllOverridesMap(): Record<string, LocalExpertOverrides> {
  try {
    const raw = localStorage.getItem(OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, LocalExpertOverrides>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function loadOverridesForApi(apiUrl: string): LocalExpertOverrides {
  const map = getAllOverridesMap();
  const entry = map[apiUrl];
  if (!entry) return createEmptyOverrides();
  return {
    created: Array.isArray(entry.created) ? entry.created : [],
    updated: entry.updated && typeof entry.updated === 'object' ? entry.updated : {},
    deleted: Array.isArray(entry.deleted) ? entry.deleted : [],
  };
}

export function saveOverridesForApi(apiUrl: string, overrides: LocalExpertOverrides): void {
  try {
    const map = getAllOverridesMap();
    map[apiUrl] = overrides;
    localStorage.setItem(OVERRIDES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

export function countPendingOverrides(overrides: LocalExpertOverrides): number {
  return (
    overrides.created.length +
    Object.keys(overrides.updated).length +
    overrides.deleted.length
  );
}

export function mergeExpertsWithOverrides(
  apiExperts: Expert[],
  overrides: LocalExpertOverrides,
): Expert[] {
  const deletedSet = new Set(overrides.deleted);
  const merged: Expert[] = [];
  const seenIds = new Set<string>();

  for (const item of overrides.created) {
    if (!deletedSet.has(item.id) && !seenIds.has(item.id)) {
      merged.push(overrides.updated[item.id] ?? item);
      seenIds.add(item.id);
    }
  }

  for (const item of apiExperts) {
    if (deletedSet.has(item.id) || seenIds.has(item.id)) continue;
    merged.push(overrides.updated[item.id] ?? item);
    seenIds.add(item.id);
  }

  return merged;
}

export function generateNextExpertId(experts: Expert[]): string {
  let maxNum = 0;
  for (const item of experts) {
    const match = /^UBU-EXP-(\d+)$/i.exec((item.id || '').trim());
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  const next = maxNum + 1;
  return `UBU-EXP-${String(next).padStart(4, '0')}`;
}

/**
 * Tests GET connectivity against an Apps Script Web App API URL.
 */
export async function testAppsScriptApiUrl(
  apiUrl: string,
): Promise<{ ok: boolean; total?: number; message: string }> {
  if (!isValidHttpUrl(apiUrl)) {
    return { ok: false, message: 'กรุณาระบุ URL ที่ขึ้นต้นด้วย https://' };
  }
  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      return { ok: false, message: `เซิร์ฟเวอร์ตอบกลับสถานะ HTTP ${response.status}` };
    }
    const payload = (await response.json()) as Partial<ExpertApiResponse>;
    if (payload.status !== 'success' || !Array.isArray(payload.data)) {
      return {
        ok: false,
        message: 'รูปแบบ JSON ไม่ตรงกับโครงสร้างระบบ (ต้องมี status: "success" และ data: [])',
      };
    }
    return {
      ok: true,
      total: payload.data.length,
      message: `เชื่อมต่อสำเร็จ พบข้อมูลวิทยากร ${payload.data.length.toLocaleString('th-TH')} ราย`,
    };
  } catch {
    return {
      ok: false,
      message: 'ไม่สามารถเชื่อมต่อปลายทางได้ กรุณาตรวจสอบสิทธิ์ Deploy (Anyone) และ URL',
    };
  }
}

/**
 * Sends a CORS-friendly POST mutation (text/plain JSON body) to Google Apps Script Web App.
 * Gracefully reports synced: false when the remote script does not implement doPost yet.
 */
export async function postExpertMutation(
  apiUrl: string,
  action: 'create' | 'update' | 'delete',
  payload: { id: string; data?: Expert },
): Promise<MutationSyncResult> {
  if (!isValidHttpUrl(apiUrl)) {
    return { synced: false, errorMessage: 'API URL ไม่ถูกต้อง' };
  }

  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action,
        id: payload.id,
        data: payload.data,
      }),
    });

    if (!response.ok) {
      return { synced: false, errorMessage: `HTTP ${response.status}` };
    }

    const text = await response.text();
    try {
      const json = JSON.parse(text) as {
        status?: string;
        ok?: boolean;
        data?: Expert;
        message?: string;
        error?: string;
      };
      if (json.status === 'success' || json.ok === true) {
        return {
          synced: true,
          expert: json.data ?? payload.data,
        };
      }
      return {
        synced: false,
        errorMessage: json.message || json.error || 'Apps Script ไม่ยอมรับคำสั่ง POST',
      };
    } catch {
      return {
        synced: false,
        errorMessage: 'ปลายทาง Apps Script ยังไม่รองรับ doPost แบบ JSON',
      };
    }
  } catch {
    return {
      synced: false,
      errorMessage: 'ไม่สามารถส่งคำสั่ง POST ไปยัง Apps Script ได้',
    };
  }
}

export const APPS_SCRIPT_DOPOST_SNIPPET = `function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents || '{}');
    var action = body.action;
    var data = body.data || {};
    var id = body.id || data.id || '';

    var result;
    if (action === 'create') {
      result = createExpert({
        fullName: data.fullName,
        faculty: data.faculty,
        department: data.department,
        position: data.academicRank,
        expertise: data.expertise,
        works: data.works,
        mainCategory: data.category,
        education: data.education,
        email: data.email,
        phone: data.officePhone,
        profileUrl: data.profileUrl,
        photoUrl: data.photoUrl
      });
    } else if (action === 'update') {
      result = updateExpert(id, {
        fullName: data.fullName,
        faculty: data.faculty,
        department: data.department,
        position: data.academicRank,
        expertise: data.expertise,
        works: data.works,
        mainCategory: data.category,
        education: data.education,
        email: data.email,
        phone: data.officePhone,
        profileUrl: data.profileUrl,
        photoUrl: data.photoUrl
      });
    } else if (action === 'delete') {
      result = deleteExpert(id);
    } else {
      return ContentService.createTextOutput(
        JSON.stringify({ status: 'error', message: 'Unknown action' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    var isOk = result && result.ok;
    return ContentService.createTextOutput(
      JSON.stringify({
        status: isOk ? 'success' : 'error',
        data: isOk ? result.data : null,
        message: isOk ? 'OK' : (result && result.message) || 'Failed'
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ status: 'error', message: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}`;
