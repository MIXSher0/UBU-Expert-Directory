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
  rowNumber?: number;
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
 * Builds a direct Google Sheet URL, optionally deep-linking to the exact row & tab gid
 * when rowNumber metadata is returned by Apps Script.
 */
export function buildGoogleSheetRowUrl(
  sheetUrl: string,
  expert?: Pick<Expert, 'rowNumber' | 'sheetGid'> | null,
  fallbackSheetGid?: string | number | null,
): string {
  const cleanUrl = isValidHttpUrl(sheetUrl) ? sheetUrl.trim() : DEFAULT_SHEET_URL;
  const rowNumber =
    typeof expert?.rowNumber === 'number' && Number.isFinite(expert.rowNumber) && expert.rowNumber >= 2
      ? Math.floor(expert.rowNumber)
      : null;

  if (!rowNumber) {
    return cleanUrl;
  }

  const [basePart, hashPart = ''] = cleanUrl.split('#');
  const existingGidMatch = /gid=(\d+)/i.exec(hashPart);
  const rawGid = expert?.sheetGid ?? fallbackSheetGid ?? (existingGidMatch ? existingGidMatch[1] : null);
  const cleanGid =
    rawGid !== null && rawGid !== undefined && String(rawGid).trim() !== ''
      ? String(rawGid).trim()
      : null;

  if (cleanGid) {
    return `${basePart}#gid=${encodeURIComponent(cleanGid)}&range=A${rowNumber}`;
  }
  return `${basePart}#range=A${rowNumber}`;
}

export interface ExpertPromptPayload {
  id?: string;
  rowNumber?: number;
  fullName: string;
  academicRank: string;
  faculty: string;
  department: string;
  category: string;
  expertise: string;
  works: string;
  education: string;
  email: string;
  officePhone: string;
  profileUrl: string;
  photoUrl: string;
}

/**
 * Generates a ready-to-paste Thai prompt for Antigravity to edit or add an expert row
 * directly in the connected Google Sheet.
 */
export function buildAntigravityExpertPrompt(
  mode: 'create' | 'edit',
  sheetUrl: string,
  payload: ExpertPromptPayload,
): string {
  const safeSheetUrl = isValidHttpUrl(sheetUrl) ? sheetUrl.trim() : DEFAULT_SHEET_URL;
  const val = (v?: string) => (v && v.trim() ? v.trim() : '-');
  const rowHint = payload.rowNumber ? ` (แถวที่ ${payload.rowNumber})` : '';

  if (mode === 'create') {
    return `ช่วยเพิ่มข้อมูลวิทยากรใหม่ 1 แถว ลงใน Google Sheet นี้ให้หน่อยครับ:
ลิงก์ Google Sheet: ${safeSheetUrl}

ข้อมูลวิทยากรที่ต้องการเพิ่ม:
- รหัส (id): ${val(payload.id) === '-' ? '(สร้างรหัสถัดไปต่อจากลำดับล่าสุด เช่น UBU-EXP-XXXX)' : val(payload.id)}
- ชื่อ-นามสกุล (fullName): ${val(payload.fullName)}
- ตำแหน่ง (academicRank): ${val(payload.academicRank)}
- คณะ/หน่วยงาน (faculty): ${val(payload.faculty)}
- ภาควิชา/สาขา (department): ${val(payload.department)}
- หมวดวิทยากรหลัก (category): ${val(payload.category)}
- ความเชี่ยวชาญ (expertise): ${val(payload.expertise)}
- ผลงาน/ประวัติการเป็นวิทยากร (works): ${val(payload.works)}
- วุฒิการศึกษา (education): ${val(payload.education)}
- อีเมล (email): ${val(payload.email)}
- เบอร์สำนักงาน (officePhone): ${val(payload.officePhone)}
- ลิงก์โปรไฟล์ (profileUrl): ${val(payload.profileUrl)}
- ลิงก์รูปโปรไฟล์ (photoUrl): ${val(payload.photoUrl)}

โปรดตรวจสอบชื่อหัวคอลัมน์จริงในชีตก่อนเขียน และอัปเดตคอลัมน์วันที่แก้ไขล่าสุด (updatedAt) เป็นเวลาปัจจุบันด้วยครับ`;
  }

  return `ช่วยตรวจสอบและแก้ไขข้อมูลวิทยากรใน Google Sheet นี้ให้ตรงกับข้อมูลด้านล่างหน่อยครับ:
ลิงก์ Google Sheet: ${safeSheetUrl}
รหัสวิทยากร (id): ${val(payload.id)}${rowHint}

ข้อมูลที่ต้องการอัปเดต:
- ชื่อ-นามสกุล (fullName): ${val(payload.fullName)}
- ตำแหน่ง (academicRank): ${val(payload.academicRank)}
- คณะ/หน่วยงาน (faculty): ${val(payload.faculty)}
- ภาควิชา/สาขา (department): ${val(payload.department)}
- หมวดวิทยากรหลัก (category): ${val(payload.category)}
- ความเชี่ยวชาญ (expertise): ${val(payload.expertise)}
- ผลงาน/ประวัติการเป็นวิทยากร (works): ${val(payload.works)}
- วุฒิการศึกษา (education): ${val(payload.education)}
- อีเมล (email): ${val(payload.email)}
- เบอร์สำนักงาน (officePhone): ${val(payload.officePhone)}
- ลิงก์โปรไฟล์ (profileUrl): ${val(payload.profileUrl)}
- ลิงก์รูปโปรไฟล์ (photoUrl): ${val(payload.photoUrl)}

ให้ค้นหาแถวที่มีรหัส "${val(payload.id)}" (หรือชื่อ "${val(payload.fullName)}") แล้วอัปเดตเฉพาะคอลัมน์ที่มีการเปลี่ยนแปลง พร้อมอัปเดตวันที่แก้ไขล่าสุด (updatedAt) เป็นเวลาปัจจุบัน และสรุปรายการที่แก้ให้ดูด้วยครับ`;
}

/**
 * Generates a ready-to-paste Thai prompt for Antigravity to upgrade the Google Apps Script
 * so the web app can sync edits (create/update/delete) directly to Google Sheet and deep-link to exact rows.
 */
export function buildAntigravitySetupPrompt(sheetUrl: string, apiUrl: string): string {
  const safeSheetUrl = isValidHttpUrl(sheetUrl) ? sheetUrl.trim() : DEFAULT_SHEET_URL;
  const safeApiUrl = isValidHttpUrl(apiUrl) ? apiUrl.trim() : DEFAULT_API_URL;

  return `ช่วยตรวจสอบและอัปเดต Google Apps Script ที่ผูกกับ Google Sheet ฐานข้อมูลวิทยากร INCAS UBU ให้รองรับการแก้ไขข้อมูลจากหน้าเว็บลง Google Sheet โดยตรง และการลิงก์ตรงไปยังแถวของวิทยากรครับ

ข้อมูลอ้างอิง:
- Google Sheet URL: ${safeSheetUrl}
- Apps Script Web App URL ปัจจุบัน: ${safeApiUrl}

สิ่งที่ต้องทำให้ครบ 3 ข้อ:
1) อ่านโครงสร้างหัวคอลัมน์จริงใน Google Sheet และโค้ด doGet(e) เดิมก่อนแก้ไข เพื่อไม่ให้ลำดับคอลัมน์หรือรูปแบบ JSON เดิมเสียหาย
2) ปรับ doGet(e) ให้ยังคงส่ง { status: "success", total, sheetGid, data: [...] } โดยเพิ่มฟิลด์:
   - sheetGid: เลข sheet.getSheetId() ของแท็บข้อมูลหลัก
   - rowNumber: เลขแถวจริงใน Google Sheet ของวิทยากรแต่ละราย (เริ่มจาก 2) เพื่อใช้เปิดลิงก์ตรงไปที่แถวนั้น (#gid=...&range=A{rowNumber})
3) เพิ่มฟังก์ชัน doPost(e) รองรับ HTTP POST (Content-Type: text/plain;charset=utf-8 ที่ body เป็น JSON) โดยมีโครงสร้างคำสั่งดังนี้:
   - { "action": "create", "id": "UBU-EXP-XXXX", "data": { id, fullName, academicRank, faculty, department, category, expertise, works, education, email, officePhone, profileUrl, photoUrl, updatedAt } } -> เพิ่มแถวใหม่ลงชีตตามลำดับคอลัมน์จริง
   - { "action": "update", "id": "UBU-EXP-XXXX", "data": { ... } } -> ค้นหาแถวจาก id แล้วอัปเดตข้อมูลและ updatedAt ในแถวนั้น
   - { "action": "delete", "id": "UBU-EXP-XXXX" } -> ค้นหาแถวจาก id แล้วลบแถวนั้นออก
   - ให้ใช้ LockService.getScriptLock() ป้องกันการเขียนชนกัน และตอบกลับเป็น JSON:
     { "status": "success", "data": { ...ข้อมูลล่าสุดพร้อม rowNumber และ sheetGid... }, "rowNumber": เลขแถว }
4) หลังจากแก้ไขโค้ดแล้ว ให้แนะนำหรือดำเนินการ Deploy Web App เวอร์ชันใหม่ (Execute as: Me, Who has access: Anyone) และแจ้ง URL /exec ล่าสุด (หากมีการเปลี่ยนแปลง) เพื่อนำมาทดสอบการเชื่อมต่อครับ`;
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
      redirect: 'follow',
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
        rowNumber?: number;
        message?: string;
        error?: string;
      };
      if (json.status === 'success' || json.ok === true) {
        const mergedExpert = json.data
          ? {
              ...payload.data,
              ...json.data,
              rowNumber: json.data.rowNumber ?? json.rowNumber ?? payload.data?.rowNumber,
            }
          : payload.data;
        return {
          synced: true,
          expert: mergedExpert as Expert | undefined,
          rowNumber: json.rowNumber ?? json.data?.rowNumber,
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
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var action = body.action;
    var data = body.data || {};
    var id = body.id || data.id || '';

    var result;
    if (action === 'create') {
      result = createExpert({
        id: id,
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
        photoUrl: data.photoUrl,
        updatedAt: data.updatedAt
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
        photoUrl: data.photoUrl,
        updatedAt: data.updatedAt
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
        rowNumber: isOk ? result.rowNumber : null,
        message: isOk ? 'OK' : (result && result.message) || 'Failed'
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ status: 'error', message: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}`;
