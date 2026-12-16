/**
 * ============================================================================
 * UBU SPEAKER DIRECTORY — MINT GREEN EDITION BACKEND (Code.gs)
 * ระบบค้นหาและจัดการข้อมูลวิทยากร มหาวิทยาลัยอุบลราชธานี
 * ============================================================================
 *
 * Architecture:
 * - Direct-access 4-file GAS Web App (Code.gs, Index.html, Styles.html, Scripts.html)
 * - Source of truth: 13-sheet Google Spreadsheet + hidden _AuditLog tab
 *   preserving all native 00_Dashboard_ค้นหา formulas and ก–ฮ faculty banners.
 * - Chunked UTF-8 byte-safe CacheService (<85KB/chunk under GAS 100KB limit)
 *   serving complete directory payload sorted by 3-tier speaker ranking.
 * - Concurrency & Integrity: LockService, validation, duplicate check,
 *   formula-injection guard (preserving lone '-'), annotated email support,
 *   and _AuditLog trail.
 * ============================================================================
 */

// ----------------------------------------------------------------------------
// 1. CONFIGURATION & CONSTANTS
// ----------------------------------------------------------------------------

const SPREADSHEET_ID = '1yHcqM8aA8pFOzwonGujBCAJOBP_vs-KpK_3rotKfM20';

const SHEETS = Object.freeze({
  DASHBOARD: '00_Dashboard_ค้นหา',
  MASTER: '01_รวมอาจารย์_ม.อุบลราชธานี',
  REVIEW: '12_รายการรอตรวจสอบ',
  AUDIT_LOG: '_AuditLog'
});

const CATEGORY_DEFS = Object.freeze([
  {
    code: 'CAT-01',
    order: 1,
    sheetName: '02_AI_และดิจิทัล',
    nameTh: 'AI และดิจิทัล',
    nameEn: 'AI & Digital Technology',
    scopeTh: 'AI, Machine Learning, Data Science, วิทยาการคอมพิวเตอร์, IT, ซอฟต์แวร์, EdTech & Smart Tech'
  },
  {
    code: 'CAT-02',
    order: 2,
    sheetName: '03_เทคโนโลยี_วิศวกรรม',
    nameTh: 'เทคโนโลยีและวิศวกรรม',
    nameEn: 'Technology & Engineering',
    scopeTh: 'วิศวกรรมศาสตร์, เทคโนโลยีอุตสาหกรรม, สถาปัตยกรรม, ฟิสิกส์, วัสดุศาสตร์, พอลิเมอร์และพลังงาน'
  },
  {
    code: 'CAT-03',
    order: 3,
    sheetName: '04_ภาษาและการสื่อสาร',
    nameTh: 'ภาษาและการสื่อสาร',
    nameEn: 'Language & Communication',
    scopeTh: 'ภาษาไทย, อังกฤษ, จีน, ญี่ปุ่น, อาเซียน/ลาว/เขมร/เวียดนาม, การแปล, นิเทศศาสตร์และสื่อ'
  },
  {
    code: 'CAT-04',
    order: 4,
    sheetName: '05_กีฬาและสุขภาพกาย',
    nameTh: 'กีฬาและสุขภาพกาย',
    nameEn: 'Sports & Physical Health',
    scopeTh: 'วิทยาศาสตร์การกีฬา, พลศึกษา, การออกกำลังกาย, กายภาพบำบัด, การยศาสตร์, เวลเนสและนวดไทย'
  },
  {
    code: 'CAT-05',
    order: 5,
    sheetName: '06_ยา_สมุนไพร_การแพทย์',
    nameTh: 'ยา สมุนไพร และการแพทย์',
    nameEn: 'Pharmacy, Herbs & Medicine',
    scopeTh: 'เภสัชศาสตร์, เภสัชกรรม, สมุนไพร, เครื่องสำอาง, แพทย์แผนไทย, แพทยศาสตร์และชีวการแพทย์'
  },
  {
    code: 'CAT-06',
    order: 6,
    sheetName: '07_พยาบาลและสาธารณสุข',
    nameTh: 'พยาบาลและสาธารณสุข',
    nameEn: 'Nursing & Public Health',
    scopeTh: 'พยาบาลศาสตร์ทุกสาขา, สาธารณสุขศาสตร์, อนามัยชุมชน, อาชีวอนามัยและความปลอดภัย'
  },
  {
    code: 'CAT-07',
    order: 7,
    sheetName: '08_เกษตรและอาหาร',
    nameTh: 'เกษตรและอาหาร',
    nameEn: 'Agriculture & Food',
    scopeTh: 'เกษตรศาสตร์, พืชไร่/พืชสวน, สัตวศาสตร์, ประมง, เทคโนโลยีอาหาร, ชีววิทยาและสิ่งแวดล้อม'
  },
  {
    code: 'CAT-08',
    order: 8,
    sheetName: '09_ธุรกิจ_การเงิน_การตลาด',
    nameTh: 'ธุรกิจ การเงิน และการตลาด',
    nameEn: 'Business, Finance & Marketing',
    scopeTh: 'บริหารธุรกิจ, บัญชี, การเงิน, การตลาดดิจิทัล, โลจิสติกส์, เศรษฐศาสตร์, ท่องเที่ยวและบริการ'
  },
  {
    code: 'CAT-09',
    order: 9,
    sheetName: '10_การศึกษาและพัฒนาคน',
    nameTh: 'การศึกษาและพัฒนาคน',
    nameEn: 'Education & Human Development',
    scopeTh: 'ครุศาสตร์/ศึกษาศาสตร์, หลักสูตรและการสอน, การบริหารการศึกษา, จิตวิทยา, HRD และคณิตศาสตร์ศึกษา'
  },
  {
    code: 'CAT-10',
    order: 10,
    sheetName: '11_กฎหมาย_สังคม_ศิลป์',
    nameTh: 'กฎหมาย สังคม และศิลป์',
    nameEn: 'Law, Society & Arts',
    scopeTh: 'นิติศาสตร์, รัฐศาสตร์, รัฐประศาสนศาสตร์, พัฒนาสังคม, ประวัติศาสตร์, ศิลปกรรม ดนตรี และออกแบบ'
  }
]);

const ROLE_PRIMARY = 'หมวดหลัก';
const ROLE_RECOMMENDED = 'แนะนำร่วม';

const HEADER_ROW = 4;
const DATA_START_ROW = 5;
const MASTER_COL_COUNT = 14; // A..K + hidden L (Expert_ID) + hidden M (Updated_At) + hidden N (Photo_URL)

const CACHE_TTL_DATA_SEC = 600;       // 10 minutes (auto-invalidated on every write)
const CACHE_CHUNK_MAX_BYTES = 85000;  // Safely below GAS CacheService 100KB UTF-8 limit
const CACHE_VER_PROP_KEY = 'UBU_MINT_CACHE_VERSION';
const LOCK_TIMEOUT_MS = 25000;

const ALLOWED_INCLUDE_FILES = Object.freeze({
  Styles: true,
  Scripts: true,
  Index: true
});

const AUDIT_LOG_HEADERS = Object.freeze([
  'Timestamp', 'Actor', 'Action', 'ExpertID', 'TargetName', 'Details'
]);

const SPEAKER_TIER_RE = /วิทยากร|บรรยาย|อบรม|เสวนา|ผู้ทรงคุณวุฒิ|ที่ปรึกษา|speaker|keynote|workshop|training/i;

// ----------------------------------------------------------------------------
// 2. WEB APP ENTRY POINTS (doGet, include)
// ----------------------------------------------------------------------------

/**
 * Serves the UBU Speaker Directory Web App UI.
 * @param {GoogleAppsScript.Events.DoGet} e
 */
function doGet(e) {
  try {
    return HtmlService.createTemplateFromFile('Index')
      .evaluate()
      .setTitle('UBU Speaker Directory — ค้นหาวิทยากร มหาวิทยาลัยอุบลราชธานี')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  } catch (error) {
    Logger.log('doGet error: ' + error.stack);
    return HtmlService.createHtmlOutput(
      '<h3>เกิดข้อผิดพลาดในการโหลดระบบ (System Error)</h3><p>กรุณาตรวจสอบการตั้งค่า SPREADSHEET_ID และไฟล์ HTML ใน Apps Script</p>'
    );
  }
}

/**
 * Includes partial HTML template files ('Styles', 'Scripts', 'Index').
 * @param {string} filename
 * @return {string}
 */
function include(filename) {
  const safeName = String(filename || '').trim();
  if (!ALLOWED_INCLUDE_FILES[safeName]) {
    throw new Error('Disallowed template include: ' + safeName);
  }
  return HtmlService.createHtmlOutputFromFile(safeName).getContent();
}

// ----------------------------------------------------------------------------
// 3. PUBLIC DIRECTORY ENDPOINT (NO LOGIN REQUIRED)
// ----------------------------------------------------------------------------

/**
 * Loads all 13 sheets, classifies speakerTier, sorts by speakerTier descending
 * then Thai alphabetical order, and caches the payload in UTF-8 byte-safe chunks.
 * @return {Object} { ok: true, data: { experts, categories, faculties, summary, updatedAt } }
 */
function getDirectoryData() {
  try {
    const cached = cacheGetJson_('directory_data');
    if (cached) {
      return ok_(cached, { cached: true });
    }

    const snapshot = loadFullSnapshot_();
    const payload = buildDirectoryPayload_(snapshot);
    cachePutJson_('directory_data', payload, CACHE_TTL_DATA_SEC);
    return ok_(payload, { cached: false });
  } catch (error) {
    Logger.log('getDirectoryData error: ' + error.stack);
    return err_('SERVER_ERROR', 'ไม่สามารถโหลดข้อมูลทำเนียบวิทยากรได้: ' + error.message, 'Failed to load directory data');
  }
}

// ----------------------------------------------------------------------------
// 4. DIRECT CRUD ENDPOINTS (13-SHEET ATOMIC SYNC, NO LOGIN REQUIRED)
// ----------------------------------------------------------------------------

/**
 * Creates a new expert and atomically syncs across Master (01), relevant
 * Category sheets (02-11), Dashboard formulas (00), Cache, and _AuditLog.
 * @param {Object} payload
 */
function createExpert(payload) {
  const validation = validateAndNormalizeExpertPayload_(payload, true);
  if (!validation.ok) return validation;

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (lockErr) {
    return err_('SERVER_ERROR', 'ระบบกำลังประมวลผลรายการอื่นอยู่ กรุณาลองใหม่อีกครั้ง', 'System busy; please retry in a moment');
  }

  try {
    const ss = getSpreadsheet_();
    const snapshot = loadFullSnapshot_(ss);
    const data = validation.record;

    // Duplicate check: (fullName, faculty)
    const dupKey = makeDuplicateKey_(data.fullName, data.faculty);
    const dup = snapshot.experts.find(function (ex) {
      return makeDuplicateKey_(ex.fullName, ex.faculty) === dupKey;
    });
    if (dup) {
      return err_(
        'DUPLICATE',
        'พบข้อมูลซ้ำในระบบ: ' + dup.fullName + ' (' + dup.faculty + ') รหัส ' + dup.id,
        'Duplicate expert already exists: ' + dup.fullName + ' (' + dup.id + ')',
        { existingId: dup.id }
      );
    }

    const newId = generateNextExpertId_(snapshot);
    const now = nowIso_();
    const newExpert = buildExpertRecordObject_(newId, data, now);

    // 1. Insert into 01_รวมอาจารย์_ม.อุบลราชธานี
    const masterSheet = getRequiredSheet_(ss, SHEETS.MASTER);
    insertExpertIntoGroupedSheet_(masterSheet, newExpert, false, null);

    // 2. Insert into Primary & Recommended category sheets (02-11)
    const targetCategoryMap = buildTargetCategoryRoleMap_(newExpert);
    Object.keys(targetCategoryMap).forEach(function (sheetName) {
      const catSheet = ss.getSheetByName(sheetName);
      if (catSheet) {
        insertExpertIntoGroupedSheet_(catSheet, newExpert, true, targetCategoryMap[sheetName]);
      }
    });

    // 3. Sync 00_Dashboard_ค้นหา formula ranges & faculty rows
    syncDashboardFormulasAndFaculties_(ss);

    // 4. Invalidate cache & write Audit Log
    invalidateDataCache_();
    appendAuditLogSafe_(
      ss,
      'web-user',
      'CREATE_EXPERT',
      newId,
      newExpert.fullName,
      'Created expert in ' + newExpert.faculty + ' | Main: ' + newExpert.mainCategory +
        (newExpert.recommendedCategories.length ? ' | Rec: ' + newExpert.recommendedCategories.join(', ') : '')
    );

    return ok_(newExpert);
  } catch (error) {
    Logger.log('createExpert error: ' + error.stack);
    return err_('SERVER_ERROR', 'ไม่สามารถเพิ่มข้อมูลวิทยากรได้: ' + error.message, 'Failed to create expert: ' + error.message);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Updates an existing expert by Expert_ID and atomically syncs across Master (01),
 * all Category sheets (02-11), Review Queue (12), Dashboard (00), Cache, and _AuditLog.
 * @param {string} expertId
 * @param {Object} payload
 */
function updateExpert(expertId, payload) {
  const targetId = String(expertId || (payload && payload.id) || '').trim();
  if (!targetId) {
    return err_('VALIDATION_ERROR', 'กรุณาระบุรหัสผู้เชี่ยวชาญที่ต้องการแก้ไข', 'Expert ID is required');
  }

  const validation = validateAndNormalizeExpertPayload_(payload, true);
  if (!validation.ok) return validation;

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (lockErr) {
    return err_('SERVER_ERROR', 'ระบบกำลังประมวลผลรายการอื่นอยู่ กรุณาลองใหม่อีกครั้ง', 'System busy; please retry in a moment');
  }

  try {
    const ss = getSpreadsheet_();
    const snapshot = loadFullSnapshot_(ss);
    const existing = snapshot.expertById[targetId];
    if (!existing) {
      return err_('NOT_FOUND', 'ไม่พบข้อมูลวิทยากร/ผู้เชี่ยวชาญรหัส ' + targetId, 'Expert not found: ' + targetId);
    }

    const data = validation.record;
    const dupKey = makeDuplicateKey_(data.fullName, data.faculty);
    const dup = snapshot.experts.find(function (ex) {
      return ex.id !== targetId && makeDuplicateKey_(ex.fullName, ex.faculty) === dupKey;
    });
    if (dup) {
      return err_(
        'DUPLICATE',
        'ชื่อและสังกัดซ้ำกับข้อมูลที่มีอยู่แล้ว (' + dup.id + ')',
        'Name and faculty conflict with existing expert (' + dup.id + ')',
        { existingId: dup.id }
      );
    }

    const now = nowIso_();
    const updatedExpert = buildExpertRecordObject_(targetId, data, now);
    const facultyChanged = existing.faculty !== updatedExpert.faculty;
    const nameChanged = existing.fullName !== updatedExpert.fullName;

    // 1. Sync Master Sheet 01
    const masterSheet = getRequiredSheet_(ss, SHEETS.MASTER);
    if (!facultyChanged && !nameChanged) {
      const updatedInMaster = updateExpertRowInPlace_(masterSheet, updatedExpert, false, null);
      if (!updatedInMaster) {
        insertExpertIntoGroupedSheet_(masterSheet, updatedExpert, false, null);
      }
    } else {
      removeExpertFromGroupedSheet_(masterSheet, targetId, false);
      insertExpertIntoGroupedSheet_(masterSheet, updatedExpert, false, null);
    }

    // 2. Sync all 10 Category Sheets (02-11)
    const oldCatMap = buildTargetCategoryRoleMap_(existing);
    const newCatMap = buildTargetCategoryRoleMap_(updatedExpert);

    CATEGORY_DEFS.forEach(function (cat) {
      const catSheet = ss.getSheetByName(cat.sheetName);
      if (!catSheet) return;
      const oldRole = oldCatMap[cat.sheetName] || null;
      const newRole = newCatMap[cat.sheetName] || null;

      if (oldRole && !newRole) {
        removeExpertFromGroupedSheet_(catSheet, targetId, true);
      } else if (!oldRole && newRole) {
        insertExpertIntoGroupedSheet_(catSheet, updatedExpert, true, newRole);
      } else if (oldRole && newRole) {
        if (!facultyChanged && !nameChanged) {
          const updatedInPlace = updateExpertRowInPlace_(catSheet, updatedExpert, true, newRole);
          if (updatedInPlace && oldRole !== newRole) {
            refreshCategoryFacultyBannerAndHeader_(catSheet, updatedExpert.faculty);
          } else if (!updatedInPlace) {
            insertExpertIntoGroupedSheet_(catSheet, updatedExpert, true, newRole);
          }
        } else {
          removeExpertFromGroupedSheet_(catSheet, targetId, true);
          insertExpertIntoGroupedSheet_(catSheet, updatedExpert, true, newRole);
        }
      }
    });

    // 3. Sync 12_รายการรอตรวจสอบ metadata if present
    syncReviewQueueMetadataIfExists_(ss, updatedExpert, now);

    // 4. Sync 00_Dashboard_ค้นหา formulas & faculty list
    syncDashboardFormulasAndFaculties_(ss);

    // 5. Invalidate cache & write Audit Log
    invalidateDataCache_();
    appendAuditLogSafe_(
      ss,
      'web-user',
      'UPDATE_EXPERT',
      targetId,
      updatedExpert.fullName,
      'Updated profile | Faculty: ' + updatedExpert.faculty + ' | Main: ' + updatedExpert.mainCategory
    );

    return ok_(updatedExpert);
  } catch (error) {
    Logger.log('updateExpert error: ' + error.stack);
    return err_('SERVER_ERROR', 'ไม่สามารถบันทึกการแก้ไขข้อมูลได้: ' + error.message, 'Failed to update expert: ' + error.message);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Deletes an expert by Expert_ID across Master (01), all 10 Category sheets (02-11),
 * and Review Queue (12), updating faculty banner counts and removing empty banners.
 * @param {string} expertId
 */
function deleteExpert(expertId) {
  const targetId = String(expertId || '').trim();
  if (!targetId) {
    return err_('VALIDATION_ERROR', 'กรุณาระบุรหัสผู้เชี่ยวชาญที่ต้องการลบ', 'Expert ID is required');
  }

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (lockErr) {
    return err_('SERVER_ERROR', 'ระบบกำลังประมวลผลรายการอื่นอยู่ กรุณาลองใหม่อีกครั้ง', 'System busy; please retry in a moment');
  }

  try {
    const ss = getSpreadsheet_();
    const snapshot = loadFullSnapshot_(ss);
    const existing = snapshot.expertById[targetId];
    if (!existing) {
      return err_('NOT_FOUND', 'ไม่พบข้อมูลวิทยากร/ผู้เชี่ยวชาญรหัส ' + targetId, 'Expert not found: ' + targetId);
    }

    // 1. Remove from Master (01)
    const masterSheet = getRequiredSheet_(ss, SHEETS.MASTER);
    removeExpertFromGroupedSheet_(masterSheet, targetId, false);

    // 2. Remove from ALL 10 category sheets (02-11)
    CATEGORY_DEFS.forEach(function (cat) {
      const catSheet = ss.getSheetByName(cat.sheetName);
      if (catSheet) {
        removeExpertFromGroupedSheet_(catSheet, targetId, true);
      }
    });

    // 3. Remove from Review Queue (12)
    removeReviewQueueRow_(ss, targetId);

    // 4. Sync Dashboard header subtitle & formulas
    syncDashboardFormulasAndFaculties_(ss);

    // 5. Invalidate cache & write Audit Log
    invalidateDataCache_();
    appendAuditLogSafe_(
      ss,
      'web-user',
      'DELETE_EXPERT',
      targetId,
      existing.fullName,
      'Deleted expert from Master, category sheets, and review queue (' + existing.faculty + ')'
    );

    return ok_({ deleted: true, id: targetId, fullName: existing.fullName });
  } catch (error) {
    Logger.log('deleteExpert error: ' + error.stack);
    return err_('SERVER_ERROR', 'ไม่สามารถลบข้อมูลวิทยากรได้: ' + error.message, 'Failed to delete expert: ' + error.message);
  } finally {
    lock.releaseLock();
  }
}

// ----------------------------------------------------------------------------
// 5. DIAGNOSTICS & MAINTENANCE HELPERS (Apps Script IDE)
// ----------------------------------------------------------------------------

/**
 * Diagnostic helper to run inside Apps Script IDE.
 * Verifies Spreadsheet connectivity, all 13 + _AuditLog tabs, tier counts, and CacheService.
 */
function testBackendHealth() {
  const ss = getSpreadsheet_();
  const sheetChecks = {};
  const requiredNames = [
    SHEETS.DASHBOARD,
    SHEETS.MASTER,
    SHEETS.REVIEW,
    SHEETS.AUDIT_LOG
  ].concat(CATEGORY_DEFS.map(function (c) { return c.sheetName; }));

  requiredNames.forEach(function (name) {
    const s = ss.getSheetByName(name);
    sheetChecks[name] = s ? { exists: true, lastRow: s.getLastRow(), hidden: s.isSheetHidden() } : { exists: false };
  });

  const snapshot = loadFullSnapshot_(ss);
  const directory = buildDirectoryPayload_(snapshot);

  // Verify chunked cache round-trip
  const cacheOk = cachePutJson_('health_probe', { ts: nowIso_(), count: snapshot.experts.length }, 60);
  const cacheRead = cacheGetJson_('health_probe');

  const report = {
    ok: true,
    spreadsheetName: ss.getName(),
    spreadsheetId: ss.getId(),
    summary: directory.summary,
    cacheHealthy: Boolean(cacheOk && cacheRead && cacheRead.count === snapshot.experts.length),
    sheets: sheetChecks,
    checkedAt: nowIso_()
  };
  Logger.log(JSON.stringify(report, null, 2));
  return report;
}

/**
 * Maintenance helper (run in Apps Script IDE) to immediately flush cached directory
 * snapshots so the Web App serves fresh Google Sheet data right away.
 */
function clearAllCache() {
  const newVersion = invalidateDataCache_() || getCacheVersion_();
  const result = ok_({
    cleared: true,
    cacheVersion: newVersion,
    clearedAt: nowIso_()
  });
  Logger.log('UBU Speaker Directory cache cleared -> new cache version: v' + newVersion);
  return result;
}

/**
 * Maintenance helper (run in Apps Script IDE if rows were added manually directly
 * in Google Sheets without an Expert_ID in Column L). Backfills missing IDs safely.
 */
function backfillMissingExpertIds() {
  const lock = LockService.getScriptLock();
  lock.waitLock(LOCK_TIMEOUT_MS);
  try {
    const ss = getSpreadsheet_();
    const masterSheet = getRequiredSheet_(ss, SHEETS.MASTER);
    const lastRow = masterSheet.getLastRow();
    if (lastRow < DATA_START_ROW) return ok_({ updated: 0 });

    const readMasterCols = Math.min(Math.max(masterSheet.getLastColumn(), 12), MASTER_COL_COUNT);
    const values = masterSheet.getRange(DATA_START_ROW, 1, lastRow - DATA_START_ROW + 1, readMasterCols).getValues();
    let maxNum = 0;
    const nameFacToId = {};

    values.forEach(function (row) {
      const id = String(row[11] || '').trim();
      const m = /^UBU-EXP-(\d+)$/.exec(id);
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
    });

    const now = nowIso_();
    let filledMaster = 0;
    for (let i = 0; i < values.length; i++) {
      const fullName = String(values[i][0] || '').trim();
      const faculty = String(values[i][1] || '').trim();
      if (!fullName || !faculty || isBannerRow_(fullName, faculty)) continue;

      let id = String(values[i][11] || '').trim();
      if (!id) {
        maxNum++;
        id = formatExpertId_(maxNum);
        values[i][11] = id;
        values[i][12] = now;
        filledMaster++;
      }
      nameFacToId[makeDuplicateKey_(fullName, faculty)] = id;
    }

    if (filledMaster > 0) {
      ensureSheetCapacity_(masterSheet, lastRow, MASTER_COL_COUNT);
      const colLM = values.map(function (r) { return [r[11], r[12]]; });
      masterSheet.getRange(DATA_START_ROW, 12, colLM.length, 2).setValues(colLM);
      masterSheet.getRange(HEADER_ROW, 12, 1, 3).setValues([['Expert_ID', 'Updated_At', 'Photo_URL']]);
      ensureHiddenSystemColumns_(masterSheet, 12, 3);
    }

    let filledCats = 0;
    CATEGORY_DEFS.forEach(function (cat) {
      const s = ss.getSheetByName(cat.sheetName);
      if (!s || s.getLastRow() < DATA_START_ROW) return;
      const readCatCols = Math.min(Math.max(s.getLastColumn(), 12), MASTER_COL_COUNT);
      const rows = s.getRange(DATA_START_ROW, 1, s.getLastRow() - DATA_START_ROW + 1, readCatCols).getValues();
      let changed = false;
      for (let i = 0; i < rows.length; i++) {
        const fn = String(rows[i][0] || '').trim();
        const fac = String(rows[i][1] || '').trim();
        if (!fn || !fac || isBannerRow_(fn, fac)) continue;
        if (!String(rows[i][11] || '').trim()) {
          const matchedId = nameFacToId[makeDuplicateKey_(fn, fac)];
          if (matchedId) {
            rows[i][11] = matchedId;
            rows[i][12] = now;
            changed = true;
            filledCats++;
          }
        }
      }
      if (changed) {
        ensureSheetCapacity_(s, s.getLastRow(), MASTER_COL_COUNT);
        s.getRange(DATA_START_ROW, 12, rows.length, 2).setValues(rows.map(function (r) { return [r[11], r[12]]; }));
        s.getRange(HEADER_ROW, 12, 1, 3).setValues([['Expert_ID', 'Updated_At', 'Photo_URL']]);
        ensureHiddenSystemColumns_(s, 12, 3);
      }
    });

    invalidateDataCache_();
    return ok_({ filledMaster: filledMaster, filledCategoryRows: filledCats });
  } finally {
    lock.releaseLock();
  }
}

// ----------------------------------------------------------------------------
// 6. SPEAKER TIER CLASSIFIER, SNAPSHOT LOADER & DIRECTORY AGGREGATOR
// ----------------------------------------------------------------------------

/**
 * Classifies an expert into 3 speaker readiness tiers based on `works`:
 * - 2: Explicit speaker / training / keynote / advisory history
 * - 1: Research / publication / academic works (non-empty)
 * - 0: Empty or dash
 * @param {string} works
 * @return {number} 2 | 1 | 0
 */
function classifySpeakerTier_(works) {
  const clean = cleanOptionalField_(works);
  if (!clean) return 0;
  if (SPEAKER_TIER_RE.test(clean)) return 2;
  return 1;
}

/**
 * Loads live data from Master (01), 10 Category sheets (02-11),
 * and category scope metadata from Dashboard (00).
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet=} ssOpt
 */
function loadFullSnapshot_(ssOpt) {
  const ss = ssOpt || getSpreadsheet_();
  const masterSheet = getRequiredSheet_(ss, SHEETS.MASTER);
  const updatedAt = nowIso_();

  // 1. Read live category scopes from 00_Dashboard_ค้นหา (rows 8..17)
  const scopeBySheet = {};
  const dashSheet = ss.getSheetByName(SHEETS.DASHBOARD);
  if (dashSheet && dashSheet.getLastRow() >= 17) {
    const dashRows = dashSheet.getRange(8, 2, 10, 3).getValues();
    for (let i = 0; i < dashRows.length; i++) {
      const sn = String(dashRows[i][0] || '').trim();
      const sc = String(dashRows[i][2] || '').trim();
      if (sn && sc) scopeBySheet[sn] = sc;
    }
  }

  // 2. Read Master Sheet 01 (columns A..N)
  const masterLastRow = masterSheet.getLastRow();
  const masterCols = Math.min(Math.max(masterSheet.getLastColumn(), 11), MASTER_COL_COUNT);
  const experts = [];
  const expertById = {};
  const expertByKey = {};

  if (masterLastRow >= DATA_START_ROW) {
    const rawMaster = masterSheet.getRange(DATA_START_ROW, 1, masterLastRow - DATA_START_ROW + 1, masterCols).getValues();
    for (let i = 0; i < rawMaster.length; i++) {
      const row = rawMaster[i];
      const fullName = cleanText_(row[0]);
      const faculty = cleanText_(row[1]);
      if (!fullName || !faculty || isBannerRow_(fullName, faculty)) continue;

      const sheetRowNum = DATA_START_ROW + i;
      const rawId = row.length > 11 ? cleanText_(row[11]) : '';
      const id = rawId || ('UBU-EXP-ROW-' + sheetRowNum);
      const rowUpdatedAt = (row.length > 12 && cleanText_(row[12])) ? cleanText_(row[12]) : updatedAt;
      const photoUrl = row.length > 13 ? cleanOptionalField_(row[13]) : '';

      const department = cleanOptionalField_(row[2]);
      const position = cleanOptionalField_(row[3]);
      const expertise = cleanOptionalField_(row[4]);
      const works = cleanOptionalField_(row[5]);
      const mainCategoryRaw = cleanOptionalField_(row[6]);
      const resolvedMainCat = resolveCategoryDef_(mainCategoryRaw);
      const mainCategory = resolvedMainCat ? resolvedMainCat.nameTh : mainCategoryRaw;
      const education = cleanOptionalField_(row[7]);
      const email = cleanOptionalField_(row[8]);
      const phone = cleanOptionalField_(row[9]);
      const profileUrl = cleanOptionalField_(row[10]);

      const expert = {
        id: id,
        fullName: fullName,
        faculty: faculty,
        department: department,
        position: position,
        expertise: expertise,
        works: works,
        mainCategory: mainCategory,
        categories: mainCategory ? [mainCategory] : [],
        recommendedCategories: [],
        education: education,
        email: email,
        phone: phone,
        profileUrl: profileUrl,
        photoUrl: photoUrl,
        speakerTier: classifySpeakerTier_(works),
        updatedAt: rowUpdatedAt
      };

      experts.push(expert);
      expertById[id] = expert;
      expertByKey[makeDuplicateKey_(fullName, faculty)] = expert;
    }
  }

  // 3. Read all 10 Category sheets (02-11) to populate recommendedCategories & accurate counts
  const categoryStats = CATEGORY_DEFS.map(function (cat) {
    const catObj = {
      code: cat.code,
      order: cat.order,
      sheetName: cat.sheetName,
      nameTh: cat.nameTh,
      nameEn: cat.nameEn,
      scopeTh: scopeBySheet[cat.sheetName] || cat.scopeTh,
      totalCount: 0,
      primaryCount: 0,
      recommendedCount: 0
    };

    const catSheet = ss.getSheetByName(cat.sheetName);
    if (!catSheet || catSheet.getLastRow() < DATA_START_ROW) {
      return catObj;
    }

    const catLastRow = catSheet.getLastRow();
    const readCols = Math.min(Math.max(catSheet.getLastColumn(), 7), MASTER_COL_COUNT);
    const catRows = catSheet.getRange(DATA_START_ROW, 1, catLastRow - DATA_START_ROW + 1, readCols).getValues();

    for (let i = 0; i < catRows.length; i++) {
      const r = catRows[i];
      const fn = cleanText_(r[0]);
      const fac = cleanText_(r[1]);
      if (!fn || !fac || isBannerRow_(fn, fac)) continue;

      const role = cleanText_(r[6]);
      catObj.totalCount++;
      if (role === ROLE_PRIMARY) {
        catObj.primaryCount++;
      } else {
        catObj.recommendedCount++;
      }

      const rowId = r.length > 11 ? cleanText_(r[11]) : '';
      const ex = (rowId && expertById[rowId]) || expertByKey[makeDuplicateKey_(fn, fac)];
      if (ex) {
        if (role === ROLE_PRIMARY) {
          if (!ex.mainCategory) ex.mainCategory = cat.nameTh;
        } else if (ex.mainCategory !== cat.nameTh) {
          if (ex.recommendedCategories.indexOf(cat.nameTh) === -1) {
            ex.recommendedCategories.push(cat.nameTh);
          }
        }
        if (ex.categories.indexOf(cat.nameTh) === -1) {
          ex.categories.push(cat.nameTh);
        }
      }
    }

    return catObj;
  });

  // Sort each expert's categories in canonical CATEGORY_DEFS order
  const catOrderMap = {};
  CATEGORY_DEFS.forEach(function (c) { catOrderMap[c.nameTh] = c.order; });
  experts.forEach(function (ex) {
    ex.categories.sort(function (a, b) { return (catOrderMap[a] || 99) - (catOrderMap[b] || 99); });
    ex.recommendedCategories.sort(function (a, b) { return (catOrderMap[a] || 99) - (catOrderMap[b] || 99); });
  });

  // Sort all experts by speakerTier descending (2 -> 1 -> 0), then Thai alphabetical order
  experts.sort(function (a, b) {
    if (b.speakerTier !== a.speakerTier) {
      return b.speakerTier - a.speakerTier;
    }
    return compareThai_(a.fullName, b.fullName);
  });

  return {
    experts: experts,
    expertById: expertById,
    categories: categoryStats,
    updatedAt: updatedAt
  };
}

/**
 * Builds the public directory payload with faculties, categories, and accurate summary counts.
 */
function buildDirectoryPayload_(snapshot) {
  const experts = snapshot.experts;
  const facultyMap = {};

  let tier2Count = 0;
  let tier1Count = 0;
  let tier0Count = 0;
  let withPhoto = 0;
  let withEmail = 0;
  let withPhone = 0;

  for (let i = 0; i < experts.length; i++) {
    const ex = experts[i];
    if (ex.speakerTier === 2) tier2Count++;
    else if (ex.speakerTier === 1) tier1Count++;
    else tier0Count++;

    if (ex.photoUrl) withPhoto++;
    if (ex.email) withEmail++;
    if (ex.phone) withPhone++;

    if (!facultyMap[ex.faculty]) {
      facultyMap[ex.faculty] = {
        name: ex.faculty,
        count: 0,
        withEmail: 0,
        withPhone: 0,
        withWorks: 0,
        withPhoto: 0,
        deptSet: {},
        domainCounts: {}
      };
    }
    const fm = facultyMap[ex.faculty];
    fm.count++;
    if (ex.email) fm.withEmail++;
    if (ex.phone) fm.withPhone++;
    if (ex.works) fm.withWorks++;
    if (ex.photoUrl) fm.withPhoto++;
    if (ex.department) fm.deptSet[ex.department] = true;
    const origin = extractOrigin_(ex.profileUrl);
    if (origin) fm.domainCounts[origin] = (fm.domainCounts[origin] || 0) + 1;
  }

  const faculties = Object.keys(facultyMap)
    .sort(compareThai_)
    .map(function (name) {
      const fm = facultyMap[name];
      let topDomain = 'https://www.ubu.ac.th';
      let topCount = 0;
      Object.keys(fm.domainCounts).forEach(function (dom) {
        if (fm.domainCounts[dom] > topCount) {
          topCount = fm.domainCounts[dom];
          topDomain = dom;
        }
      });
      return {
        name: fm.name,
        count: fm.count,
        withEmail: fm.withEmail,
        withPhone: fm.withPhone,
        withWorks: fm.withWorks,
        withPhoto: fm.withPhoto,
        departments: Object.keys(fm.deptSet).sort(compareThai_),
        topDomain: topDomain
      };
    });

  return {
    experts: experts,
    categories: snapshot.categories,
    faculties: faculties,
    summary: {
      totalExperts: experts.length,
      totalFaculties: faculties.length,
      totalCategories: snapshot.categories.length,
      tier2Count: tier2Count,
      tier1Count: tier1Count,
      tier0Count: tier0Count,
      withPhoto: withPhoto,
      withEmail: withEmail,
      withPhone: withPhone
    },
    updatedAt: snapshot.updatedAt
  };
}

// ----------------------------------------------------------------------------
// 7. 13-SHEET GROUPED ROW & BANNER SYNC HELPERS
// ----------------------------------------------------------------------------

/**
 * Formats an expert record into a 14-column array [A..N] for sheet 01 or sheets 02-11.
 * Empty optional visible fields (C..K) become '-' to keep 00_Dashboard_ค้นหา COUNTIFS formulas exact.
 * Hidden Column N (Photo_URL) uses empty string '' when absent so URLs stay clean.
 */
function buildSheetRowArray_(expert, isCategorySheet, roleLabel) {
  return [
    sanitizeCellValue_(expert.fullName, false),
    sanitizeCellValue_(expert.faculty, false),
    sanitizeCellValue_(expert.department, true),
    sanitizeCellValue_(expert.position, true),
    sanitizeCellValue_(expert.expertise, true),
    sanitizeCellValue_(expert.works, true),
    sanitizeCellValue_(isCategorySheet ? (roleLabel || ROLE_PRIMARY) : expert.mainCategory, true),
    sanitizeCellValue_(expert.education, true),
    sanitizeCellValue_(expert.email, true),
    sanitizeCellValue_(expert.phone, true),
    sanitizeCellValue_(expert.profileUrl, true),
    expert.id,
    expert.updatedAt,
    sanitizeCellValue_(expert.photoUrl, false)
  ];
}

function formatFacultyBannerText_(faculty, count, isCategorySheet, primaryCount, recommendedCount) {
  if (isCategorySheet) {
    return '▸ ' + faculty + '  —  จำนวน ' + count + ' ราย (หมวดหลัก ' + primaryCount + ' | แนะนำร่วม ' + recommendedCount + ')';
  }
  return '▸ ' + faculty + '  —  จำนวน ' + count + ' ราย';
}

function parseFacultyFromBanner_(cellA) {
  const str = String(cellA || '').trim();
  if (!str.startsWith('▸')) return '';
  const withoutArrow = str.slice(1).trim();
  const sepIdx = withoutArrow.indexOf('—');
  return (sepIdx !== -1 ? withoutArrow.slice(0, sepIdx) : withoutArrow).trim();
}

/**
 * Inserts a single expert row into a grouped sheet (01 or 02-11), maintaining
 * ก–ฮ faculty group order, alphabetical name order within the faculty, accurate
 * group banner counts, and updated sheet title/subtitle in rows 1-2.
 */
function insertExpertIntoGroupedSheet_(sheet, expert, isCategorySheet, roleLabel) {
  ensureSheetCapacity_(sheet, DATA_START_ROW + 2, MASTER_COL_COUNT);
  const rowArray = buildSheetRowArray_(expert, isCategorySheet, roleLabel);
  const lastRow = sheet.getLastRow();

  if (lastRow < DATA_START_ROW) {
    const bannerRowArr = [
      formatFacultyBannerText_(
        expert.faculty,
        1,
        isCategorySheet,
        roleLabel === ROLE_PRIMARY ? 1 : 0,
        roleLabel === ROLE_RECOMMENDED ? 1 : 0
      ),
      '', '', '', '', '', '', '', '', '', '', '', '', ''
    ];
    sheet.getRange(DATA_START_ROW, 1, 2, MASTER_COL_COUNT).setValues([bannerRowArr, rowArray]);
    styleBannerRow_(sheet, DATA_START_ROW);
    sheet.getRange(HEADER_ROW, 12, 1, 3).setValues([['Expert_ID', 'Updated_At', 'Photo_URL']]);
    ensureHiddenSystemColumns_(sheet, 12, 3);
    updateSheetSummaryHeader_(sheet, isCategorySheet);
    return;
  }

  const readCols = Math.min(Math.max(sheet.getLastColumn(), 7), MASTER_COL_COUNT);
  const rows = sheet.getRange(DATA_START_ROW, 1, lastRow - DATA_START_ROW + 1, readCols).getValues();
  const groups = parseSheetGroups_(rows);

  let targetGroup = null;
  for (let g = 0; g < groups.length; g++) {
    if (groups[g].faculty === expert.faculty) {
      targetGroup = groups[g];
      break;
    }
  }

  if (targetGroup) {
    let insertSheetRow = targetGroup.endSheetRow + 1;
    for (let i = 0; i < targetGroup.members.length; i++) {
      if (compareThai_(expert.fullName, targetGroup.members[i].fullName) < 0) {
        insertSheetRow = targetGroup.members[i].sheetRow;
        break;
      }
    }

    if (insertSheetRow <= sheet.getMaxRows()) {
      sheet.insertRowBefore(insertSheetRow);
    } else {
      sheet.insertRowAfter(sheet.getMaxRows());
    }
    sheet.getRange(insertSheetRow, 1, 1, MASTER_COL_COUNT).setValues([rowArray]);

    const templateRow = insertSheetRow === targetGroup.bannerSheetRow + 1
      ? insertSheetRow + 1
      : insertSheetRow - 1;
    if (templateRow > targetGroup.bannerSheetRow && templateRow <= sheet.getLastRow()) {
      sheet.getRange(templateRow, 1, 1, 11).copyFormatToRange(sheet, 1, 11, insertSheetRow, insertSheetRow);
    }

    const newCount = targetGroup.members.length + 1;
    const newPrimary = targetGroup.primaryCount + (roleLabel === ROLE_PRIMARY ? 1 : 0);
    const newRec = targetGroup.recommendedCount + (roleLabel === ROLE_RECOMMENDED ? 1 : 0);
    sheet.getRange(targetGroup.bannerSheetRow, 1).setValue(
      formatFacultyBannerText_(expert.faculty, newCount, isCategorySheet, newPrimary, newRec)
    );
  } else {
    let insertSheetRow = lastRow + 1;
    for (let g = 0; g < groups.length; g++) {
      if (compareThai_(expert.faculty, groups[g].faculty) < 0) {
        insertSheetRow = groups[g].bannerSheetRow;
        break;
      }
    }

    const bannerText = formatFacultyBannerText_(
      expert.faculty,
      1,
      isCategorySheet,
      roleLabel === ROLE_PRIMARY ? 1 : 0,
      roleLabel === ROLE_RECOMMENDED ? 1 : 0
    );
    const bannerArr = [bannerText, '', '', '', '', '', '', '', '', '', '', '', '', ''];

    if (insertSheetRow <= lastRow) {
      sheet.insertRowsBefore(insertSheetRow, 2);
    } else {
      ensureSheetCapacity_(sheet, insertSheetRow + 1, MASTER_COL_COUNT);
    }
    sheet.getRange(insertSheetRow, 1, 2, MASTER_COL_COUNT).setValues([bannerArr, rowArray]);

    if (groups.length > 0) {
      const sampleBannerRow = groups[0].bannerSheetRow >= insertSheetRow
        ? groups[0].bannerSheetRow + 2
        : groups[0].bannerSheetRow;
      sheet.getRange(sampleBannerRow, 1, 1, 11).copyFormatToRange(sheet, 1, 11, insertSheetRow, insertSheetRow);
      const sampleDataRow = sampleBannerRow + 1;
      if (sampleDataRow <= sheet.getLastRow()) {
        sheet.getRange(sampleDataRow, 1, 1, 11).copyFormatToRange(sheet, 1, 11, insertSheetRow + 1, insertSheetRow + 1);
      }
    } else {
      styleBannerRow_(sheet, insertSheetRow);
    }
  }

  sheet.getRange(HEADER_ROW, 12, 1, 3).setValues([['Expert_ID', 'Updated_At', 'Photo_URL']]);
  ensureHiddenSystemColumns_(sheet, 12, 3);
  updateSheetSummaryHeader_(sheet, isCategorySheet);
}

/**
 * Updates an existing expert row in place by matching Expert_ID in Column L.
 * @return {boolean} true if found and updated
 */
function updateExpertRowInPlace_(sheet, expert, isCategorySheet, roleLabel) {
  const lastRow = sheet.getLastRow();
  if (lastRow < DATA_START_ROW || sheet.getLastColumn() < 12) return false;

  const idValues = sheet.getRange(DATA_START_ROW, 12, lastRow - DATA_START_ROW + 1, 1).getValues();
  for (let i = 0; i < idValues.length; i++) {
    if (String(idValues[i][0] || '').trim() === expert.id) {
      const targetRow = DATA_START_ROW + i;
      ensureSheetCapacity_(sheet, targetRow, MASTER_COL_COUNT);
      sheet.getRange(targetRow, 1, 1, MASTER_COL_COUNT).setValues([
        buildSheetRowArray_(expert, isCategorySheet, roleLabel)
      ]);
      sheet.getRange(HEADER_ROW, 12, 1, 3).setValues([['Expert_ID', 'Updated_At', 'Photo_URL']]);
      ensureHiddenSystemColumns_(sheet, 12, 3);
      return true;
    }
  }
  return false;
}

/**
 * Removes an expert by Expert_ID from a grouped sheet (01 or 02-11), updates
 * the faculty group banner count, removes empty banners, and refreshes headers.
 * @return {boolean} true if removed
 */
function removeExpertFromGroupedSheet_(sheet, expertId, isCategorySheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow < DATA_START_ROW || sheet.getLastColumn() < 12) return false;

  const readCols = Math.min(Math.max(sheet.getLastColumn(), 12), MASTER_COL_COUNT);
  const rows = sheet.getRange(DATA_START_ROW, 1, lastRow - DATA_START_ROW + 1, readCols).getValues();
  let foundIdx = -1;
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][11] || '').trim() === expertId) {
      foundIdx = i;
      break;
    }
  }
  if (foundIdx === -1) return false;

  const targetFaculty = cleanText_(rows[foundIdx][1]);
  const deleteSheetRow = DATA_START_ROW + foundIdx;
  sheet.deleteRow(deleteSheetRow);

  const newLastRow = sheet.getLastRow();
  if (newLastRow >= DATA_START_ROW) {
    const remaining = sheet.getRange(DATA_START_ROW, 1, newLastRow - DATA_START_ROW + 1, Math.min(sheet.getLastColumn(), MASTER_COL_COUNT)).getValues();
    const groups = parseSheetGroups_(remaining);
    for (let g = 0; g < groups.length; g++) {
      if (groups[g].faculty === targetFaculty) {
        if (groups[g].members.length === 0) {
          sheet.deleteRow(groups[g].bannerSheetRow);
        } else {
          sheet.getRange(groups[g].bannerSheetRow, 1).setValue(
            formatFacultyBannerText_(
              targetFaculty,
              groups[g].members.length,
              isCategorySheet,
              groups[g].primaryCount,
              groups[g].recommendedCount
            )
          );
        }
        break;
      }
    }
  }

  updateSheetSummaryHeader_(sheet, isCategorySheet);
  return true;
}

function refreshCategoryFacultyBannerAndHeader_(sheet, faculty) {
  const lastRow = sheet.getLastRow();
  if (lastRow < DATA_START_ROW) return;
  const rows = sheet.getRange(DATA_START_ROW, 1, lastRow - DATA_START_ROW + 1, Math.min(sheet.getLastColumn(), MASTER_COL_COUNT)).getValues();
  const groups = parseSheetGroups_(rows);
  for (let g = 0; g < groups.length; g++) {
    if (groups[g].faculty === faculty) {
      sheet.getRange(groups[g].bannerSheetRow, 1).setValue(
        formatFacultyBannerText_(
          faculty,
          groups[g].members.length,
          true,
          groups[g].primaryCount,
          groups[g].recommendedCount
        )
      );
      break;
    }
  }
  updateSheetSummaryHeader_(sheet, true);
}

function parseSheetGroups_(rows) {
  const groups = [];
  let currentGroup = null;

  for (let i = 0; i < rows.length; i++) {
    const a = cleanText_(rows[i][0]);
    const b = cleanText_(rows[i][1]);
    const sheetRow = DATA_START_ROW + i;

    if (isBannerRow_(a, b)) {
      currentGroup = {
        faculty: parseFacultyFromBanner_(a),
        bannerSheetRow: sheetRow,
        endSheetRow: sheetRow,
        members: [],
        primaryCount: 0,
        recommendedCount: 0
      };
      groups.push(currentGroup);
    } else if (a && b) {
      if (!currentGroup || currentGroup.faculty !== b) {
        currentGroup = {
          faculty: b,
          bannerSheetRow: sheetRow,
          endSheetRow: sheetRow,
          members: [],
          primaryCount: 0,
          recommendedCount: 0
        };
        groups.push(currentGroup);
      }
      const role = rows[i].length > 6 ? cleanText_(rows[i][6]) : '';
      currentGroup.members.push({ fullName: a, sheetRow: sheetRow, role: role });
      currentGroup.endSheetRow = sheetRow;
      if (role === ROLE_PRIMARY) currentGroup.primaryCount++;
      else if (role === ROLE_RECOMMENDED) currentGroup.recommendedCount++;
    }
  }
  return groups;
}

function updateSheetSummaryHeader_(sheet, isCategorySheet) {
  const lastRow = sheet.getLastRow();
  let total = 0;
  let primary = 0;
  let rec = 0;
  const facSet = {};

  if (lastRow >= DATA_START_ROW) {
    const vals = sheet.getRange(DATA_START_ROW, 1, lastRow - DATA_START_ROW + 1, 7).getValues();
    for (let i = 0; i < vals.length; i++) {
      const a = cleanText_(vals[i][0]);
      const b = cleanText_(vals[i][1]);
      if (!a || !b || isBannerRow_(a, b)) continue;
      total++;
      facSet[b] = true;
      const g = cleanText_(vals[i][6]);
      if (g === ROLE_PRIMARY) primary++;
      else if (g === ROLE_RECOMMENDED) rec++;
    }
  }

  const facCount = Object.keys(facSet).length;
  if (!isCategorySheet) {
    sheet.getRange(1, 1).setValue('ทำเนียบคณาจารย์และวิทยากร มหาวิทยาลัยอุบลราชธานี (ทั้งหมด ' + total + ' ราย)');
    sheet.getRange(2, 1).setValue('รวม ' + total + ' ราย จาก ' + facCount + ' คณะ/หน่วยงาน แยกกลุ่มคณะเรียง ก–ฮ | ใช้ตัวกรองแถว 4 เพื่อค้นหา');
  } else {
    sheet.getRange(2, 1).setValue(
      'รวม ' + total + ' ราย (หมวดหลัก ' + primary + ' | แนะนำร่วม ' + rec + ') จาก ' + facCount + ' คณะ/หน่วยงาน | จัดกลุ่มตามคณะเรียง ก–ฮ'
    );
  }
}

/**
 * Ensures `00_Dashboard_ค้นหา` native Sheets formulas cover all rows in Master (01)
 * and Category sheets (02-11), adds any newly created faculty rows, and refreshes A2.
 */
function syncDashboardFormulasAndFaculties_(ss) {
  const dash = ss.getSheetByName(SHEETS.DASHBOARD);
  if (!dash) return;

  const master = ss.getSheetByName(SHEETS.MASTER);
  const masterLastRow = master ? master.getLastRow() : DATA_START_ROW;

  const facSet = {};
  let totalExperts = 0;
  if (master && masterLastRow >= DATA_START_ROW) {
    const mVals = master.getRange(DATA_START_ROW, 1, masterLastRow - DATA_START_ROW + 1, 2).getValues();
    for (let i = 0; i < mVals.length; i++) {
      const a = cleanText_(mVals[i][0]);
      const b = cleanText_(mVals[i][1]);
      if (a && b && !isBannerRow_(a, b)) {
        totalExperts++;
        facSet[b] = true;
      }
    }
  }
  const activeFaculties = Object.keys(facSet).sort(compareThai_);

  const b5Formula = String(dash.getRange('B5').getFormula() || '');
  const curMasterEndMatch = /!B5:B(\d+)/.exec(b5Formula);
  const curMasterEnd = curMasterEndMatch ? parseInt(curMasterEndMatch[1], 10) : 924;
  const targetMasterEnd = masterLastRow > curMasterEnd ? (masterLastRow + 200) : curMasterEnd;

  const dashLastRow = dash.getLastRow();
  let totalRowIdx = -1;
  const existingDashFaculties = {};
  if (dashLastRow >= 21) {
    const colA = dash.getRange(21, 1, dashLastRow - 20, 1).getValues();
    for (let i = 0; i < colA.length; i++) {
      const txt = cleanText_(colA[i][0]);
      if (txt.indexOf('รวมทั้งหมด') === 0) {
        totalRowIdx = 21 + i;
        break;
      }
      if (txt) existingDashFaculties[txt] = 21 + i;
    }
  }

  const missingFaculties = activeFaculties.filter(function (f) { return !existingDashFaculties[f]; });
  if (missingFaculties.length > 0 && totalRowIdx > 21) {
    dash.insertRowsBefore(totalRowIdx, missingFaculties.length);
    for (let i = 0; i < missingFaculties.length; i++) {
      const r = totalRowIdx + i;
      const facName = missingFaculties[i];
      dash.getRange(r, 1).setValue(sanitizeCellValue_(facName, false));
      dash.getRange(r, 2).setFormula("=COUNTIF('" + SHEETS.MASTER + "'!B5:B" + targetMasterEnd + ',A' + r + ')');
      dash.getRange(r, 3).setFormula('=IF($B$5>0,B' + r + '/$B$5,0)');
      dash.getRange(r, 4).setFormula("=COUNTIFS('" + SHEETS.MASTER + "'!B5:B" + targetMasterEnd + ',A' + r + ",'" + SHEETS.MASTER + "'!I5:I" + targetMasterEnd + ',"<>-")');
      dash.getRange(r, 5).setFormula("=COUNTIFS('" + SHEETS.MASTER + "'!B5:B" + targetMasterEnd + ',A' + r + ",'" + SHEETS.MASTER + "'!F5:F" + targetMasterEnd + ',"<>-")');
      dash.getRange(r - 1, 1, 1, 5).copyFormatToRange(dash, 1, 5, r, r);
    }
    const newTotalRow = totalRowIdx + missingFaculties.length;
    const lastFacRow = newTotalRow - 1;
    dash.getRange('E5').setFormula('=COUNTA(A21:A' + lastFacRow + ')');
    dash.getRange(newTotalRow, 2).setFormula('=SUM(B21:B' + lastFacRow + ')');
    dash.getRange(newTotalRow, 3).setFormula('=SUM(C21:C' + lastFacRow + ')');
    dash.getRange(newTotalRow, 4).setFormula('=SUM(D21:D' + lastFacRow + ')');
    dash.getRange(newTotalRow, 5).setFormula('=SUM(E21:E' + lastFacRow + ')');
    dash.getRange(newTotalRow, 6).setValue('ครบทั้ง ' + (lastFacRow - 20) + ' คณะ/หน่วยงาน');
    totalRowIdx = newTotalRow;
  }

  if (targetMasterEnd > curMasterEnd) {
    dash.getRange('B5').setFormula("=COUNTA('" + SHEETS.MASTER + "'!B5:B" + targetMasterEnd + ')');
    dash.getRange('C5').setFormula("=COUNTIFS('" + SHEETS.MASTER + "'!B5:B" + targetMasterEnd + ',"<>",\'' + SHEETS.MASTER + "'!I5:I" + targetMasterEnd + ',"<>-")');
    dash.getRange('D5').setFormula("=COUNTIFS('" + SHEETS.MASTER + "'!B5:B" + targetMasterEnd + ',"<>",\'' + SHEETS.MASTER + "'!F5:F" + targetMasterEnd + ',"<>-")');

    const lastFacRow = totalRowIdx > 21 ? totalRowIdx - 1 : 36;
    for (let r = 21; r <= lastFacRow; r++) {
      dash.getRange(r, 2).setFormula("=COUNTIF('" + SHEETS.MASTER + "'!B5:B" + targetMasterEnd + ',A' + r + ')');
      dash.getRange(r, 4).setFormula("=COUNTIFS('" + SHEETS.MASTER + "'!B5:B" + targetMasterEnd + ',A' + r + ",'" + SHEETS.MASTER + "'!I5:I" + targetMasterEnd + ',"<>-")');
      dash.getRange(r, 5).setFormula("=COUNTIFS('" + SHEETS.MASTER + "'!B5:B" + targetMasterEnd + ',A' + r + ",'" + SHEETS.MASTER + "'!F5:F" + targetMasterEnd + ',"<>-")');
    }
  }

  for (let i = 0; i < CATEGORY_DEFS.length; i++) {
    const cat = CATEGORY_DEFS[i];
    const catSheet = ss.getSheetByName(cat.sheetName);
    if (!catSheet) continue;
    const catLastRow = catSheet.getLastRow();
    const dashRow = 8 + i;
    const eFormula = String(dash.getRange(dashRow, 5).getFormula() || '');
    const match = /!B5:B(\d+)/.exec(eFormula);
    const curCatEnd = match ? parseInt(match[1], 10) : 294;
    if (catLastRow > curCatEnd) {
      const nextEnd = catLastRow + 150;
      dash.getRange(dashRow, 5).setFormula("=COUNTA('" + cat.sheetName + "'!B5:B" + nextEnd + ')');
      dash.getRange(dashRow, 6).setFormula("=COUNTIF('" + cat.sheetName + "'!G5:G" + nextEnd + ',"' + ROLE_PRIMARY + '")');
      dash.getRange(dashRow, 7).setFormula("=COUNTIF('" + cat.sheetName + "'!G5:G" + nextEnd + ',"' + ROLE_RECOMMENDED + '")');
    }
  }

  dash.getRange('A2').setValue(
    'รวมอาจารย์ นักวิจัย และผู้เชี่ยวชาญ ม.อุบลราชธานี ทั้งหมด ' + totalExperts +
    ' ราย (' + activeFaculties.length + ' คณะ/หน่วยงาน) | แยก 10 หมวดวิทยากรและจัดกลุ่มคณะเรียง ก–ฮ'
  );
}

function styleBannerRow_(sheet, rowNum) {
  sheet.getRange(rowNum, 1, 1, 11)
    .setBackground('#E8EEF7')
    .setFontWeight('bold')
    .setFontColor('#173B70');
}

// ----------------------------------------------------------------------------
// 8. REVIEW QUEUE (12_รายการรอตรวจสอบ) & AUDIT LOG HELPERS
// ----------------------------------------------------------------------------

function findReviewRowByExpertId_(reviewSheet, expertId) {
  const lastRow = reviewSheet.getLastRow();
  if (lastRow < DATA_START_ROW || reviewSheet.getLastColumn() < 7) return -1;
  const ids = reviewSheet.getRange(DATA_START_ROW, 7, lastRow - DATA_START_ROW + 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0] || '').trim() === expertId) {
      return DATA_START_ROW + i;
    }
  }
  return -1;
}

function syncReviewQueueMetadataIfExists_(ss, expert, timestamp) {
  const reviewSheet = ss.getSheetByName(SHEETS.REVIEW);
  if (!reviewSheet) return;
  const rowIdx = findReviewRowByExpertId_(reviewSheet, expert.id);
  if (rowIdx === -1) return;

  reviewSheet.getRange(rowIdx, 2, 1, 3).setValues([[
    sanitizeCellValue_(expert.fullName, false),
    sanitizeCellValue_(expert.faculty, false),
    sanitizeCellValue_(expert.position, true)
  ]]);
  reviewSheet.getRange(rowIdx, 6).setValue(sanitizeCellValue_(expert.profileUrl, true));
  reviewSheet.getRange(rowIdx, 8).setValue(timestamp);
}

function removeReviewQueueRow_(ss, expertId) {
  const reviewSheet = ss.getSheetByName(SHEETS.REVIEW);
  if (!reviewSheet) return;
  const rowIdx = findReviewRowByExpertId_(reviewSheet, expertId);
  if (rowIdx > 0) {
    reviewSheet.deleteRow(rowIdx);
  }
}

function ensureSystemSheet_(ss, sheetName, headers) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  if (!sheet.isSheetHidden()) {
    sheet.hideSheet();
  }
  return sheet;
}

function appendAuditLog_(ss, actor, action, expertId, targetName, details) {
  const sheet = ensureSystemSheet_(ss, SHEETS.AUDIT_LOG, AUDIT_LOG_HEADERS);
  sheet.appendRow([
    nowIso_(),
    sanitizeCellValue_(actor || 'web-user', false),
    sanitizeCellValue_(action || 'UNKNOWN', false),
    sanitizeCellValue_(expertId || '-', false),
    sanitizeCellValue_(targetName || '-', false),
    sanitizeCellValue_(details || '', false)
  ]);
}

function appendAuditLogSafe_(ss, actor, action, expertId, targetName, details) {
  try {
    appendAuditLog_(ss, actor, action, expertId, targetName, details);
  } catch (err) {
    Logger.log('AuditLog write warning: ' + err.message);
  }
}

// ----------------------------------------------------------------------------
// 9. SMART UTF-8 BYTE-SAFE CHUNKED CACHE SERVICE
// ----------------------------------------------------------------------------

function getCacheVersion_() {
  const cache = CacheService.getScriptCache();
  let ver = cache.get(CACHE_VER_PROP_KEY);
  if (!ver) {
    const props = PropertiesService.getScriptProperties();
    ver = props.getProperty(CACHE_VER_PROP_KEY) || '1';
    cache.put(CACHE_VER_PROP_KEY, ver, 21600);
  }
  return ver;
}

function invalidateDataCache_() {
  try {
    const props = PropertiesService.getScriptProperties();
    const nextVer = String((parseInt(props.getProperty(CACHE_VER_PROP_KEY) || '1', 10) || 1) + 1);
    props.setProperty(CACHE_VER_PROP_KEY, nextVer);
    CacheService.getScriptCache().put(CACHE_VER_PROP_KEY, nextVer, 21600);
    return nextVer;
  } catch (err) {
    Logger.log('Cache invalidation warning: ' + err.message);
    return null;
  }
}

/**
 * Splits a string into chunks where EVERY chunk's UTF-8 byte length is strictly
 * <= maxBytes (preventing GAS CacheService 100KB errors on Thai multi-byte text).
 */
function splitStringByUtf8Bytes_(str, maxBytes) {
  const chunks = [];
  let chunkStart = 0;
  let byteCount = 0;
  let i = 0;

  while (i < str.length) {
    const code = str.charCodeAt(i);
    let charBytes = 1;
    let charUnits = 1;

    if (code <= 0x7F) {
      charBytes = 1;
    } else if (code <= 0x7FF) {
      charBytes = 2;
    } else if (code >= 0xD800 && code <= 0xDBFF && i + 1 < str.length) {
      charBytes = 4;
      charUnits = 2;
    } else {
      charBytes = 3;
    }

    if (byteCount + charBytes > maxBytes && i > chunkStart) {
      chunks.push(str.slice(chunkStart, i));
      chunkStart = i;
      byteCount = 0;
    }
    byteCount += charBytes;
    i += charUnits;
  }

  if (chunkStart < str.length || chunks.length === 0) {
    chunks.push(str.slice(chunkStart));
  }
  return chunks;
}

function cachePutJson_(logicalKey, obj, ttlSec) {
  try {
    const json = JSON.stringify(obj);
    const ver = getCacheVersion_();
    const prefix = 'ubu_mint_v' + ver + '_' + logicalKey;
    const chunks = splitStringByUtf8Bytes_(json, CACHE_CHUNK_MAX_BYTES);

    const batch = {};
    batch[prefix + '_m'] = JSON.stringify({ n: chunks.length });
    for (let i = 0; i < chunks.length; i++) {
      batch[prefix + '_' + i] = chunks[i];
    }
    CacheService.getScriptCache().putAll(batch, ttlSec || CACHE_TTL_DATA_SEC);
    return true;
  } catch (err) {
    Logger.log('cachePutJson_ skipped for ' + logicalKey + ': ' + err.message);
    return false;
  }
}

function cacheGetJson_(logicalKey) {
  try {
    const cache = CacheService.getScriptCache();
    const ver = getCacheVersion_();
    const prefix = 'ubu_mint_v' + ver + '_' + logicalKey;
    const metaRaw = cache.get(prefix + '_m');
    if (!metaRaw) return null;

    const meta = JSON.parse(metaRaw);
    const n = Number(meta && meta.n);
    if (!n || n < 1 || n > 100) return null;

    const keys = [];
    for (let i = 0; i < n; i++) {
      keys.push(prefix + '_' + i);
    }
    const fetched = cache.getAll(keys);
    const parts = [];
    for (let i = 0; i < n; i++) {
      const part = fetched[keys[i]];
      if (part === null || part === undefined) return null;
      parts.push(part);
    }
    return JSON.parse(parts.join(''));
  } catch (err) {
    Logger.log('cacheGetJson_ miss for ' + logicalKey + ': ' + err.message);
    return null;
  }
}

// ----------------------------------------------------------------------------
// 10. VALIDATION, SANITIZATION & UTILITY HELPERS
// ----------------------------------------------------------------------------

/**
 * Guards against Spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`)
 * while preserving the workbook's canonical lone `'-'` placeholder for empty fields.
 */
function sanitizeCellValue_(value, allowEmptyDash) {
  if (value === null || value === undefined) {
    return allowEmptyDash ? '-' : '';
  }
  const rawStr = String(value);
  const trimmed = rawStr.trim();
  if (!trimmed) {
    return allowEmptyDash ? '-' : '';
  }
  if (trimmed === '-') {
    return '-';
  }
  const firstRaw = rawStr.charAt(0);
  const firstTrimmed = trimmed.charAt(0);
  if (
    firstRaw === '\t' || firstRaw === '\r' ||
    firstTrimmed === '=' || firstTrimmed === '+' ||
    firstTrimmed === '-' || firstTrimmed === '@'
  ) {
    return "'" + trimmed;
  }
  return trimmed;
}

/**
 * Validates and normalizes expert payload for createExpert and updateExpert.
 */
function validateAndNormalizeExpertPayload_(payload, requireCategory) {
  const p = payload || {};
  const fullName = cleanOptionalField_(p.fullName);
  const faculty = cleanOptionalField_(p.faculty);
  const department = cleanOptionalField_(p.department);
  const position = cleanOptionalField_(p.position);
  const expertise = cleanOptionalField_(p.expertise);
  const works = cleanOptionalField_(p.works);
  const education = cleanOptionalField_(p.education);
  const email = cleanOptionalField_(p.email);
  const phone = cleanOptionalField_(p.phone);
  const profileUrl = cleanOptionalField_(p.profileUrl);
  const photoUrl = cleanOptionalField_(
    p.photoUrl !== undefined ? p.photoUrl
      : (p.Photo_URL !== undefined ? p.Photo_URL
        : (p.photo_url !== undefined ? p.photo_url : p['ลิงก์รูปโปรไฟล์']))
  );

  if (!fullName) {
    return err_('VALIDATION_ERROR', 'กรุณาระบุชื่อ-นามสกุลผู้เชี่ยวชาญ', 'Full name is required');
  }
  if (fullName.length > 250) {
    return err_('VALIDATION_ERROR', 'ชื่อ-นามสกุลต้องไม่เกิน 250 ตัวอักษร', 'Full name must not exceed 250 characters');
  }
  if (!faculty) {
    return err_('VALIDATION_ERROR', 'กรุณาระบุคณะ / วิทยาลัย / หน่วยงาน', 'Faculty / unit is required');
  }
  if (faculty.length > 250) {
    return err_('VALIDATION_ERROR', 'ชื่อคณะ/หน่วยงานต้องไม่เกิน 250 ตัวอักษร', 'Faculty name must not exceed 250 characters');
  }

  const mainCatRaw = cleanOptionalField_(p.mainCategory);
  const mainCatDef = resolveCategoryDef_(mainCatRaw);
  if (requireCategory && !mainCatDef) {
    return err_(
      'VALIDATION_ERROR',
      'กรุณาเลือกหมวดวิทยากรหลักที่ถูกต้อง (1 ใน 10 หมวด UBU Academy)',
      'A valid primary category (1 of 10 UBU categories) is required'
    );
  }

  if (profileUrl && !/^https?:\/\/\S+$/i.test(profileUrl)) {
    return err_(
      'VALIDATION_ERROR',
      'ลิงก์โปรไฟล์ต้องขึ้นต้นด้วย http:// หรือ https://',
      'Profile URL must start with http:// or https://'
    );
  }

  if (photoUrl && !/^https?:\/\/\S+$/i.test(photoUrl)) {
    return err_(
      'VALIDATION_ERROR',
      'ลิงก์รูปโปรไฟล์ต้องขึ้นต้นด้วย http:// หรือ https://',
      'Photo URL must start with http:// or https://'
    );
  }

  if (email) {
    const emailParts = email.split(/[,;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    for (let i = 0; i < emailParts.length; i++) {
      // Allow optional trailing parenthetical annotation (e.g. "research@ubu.ac.th (อีเมลกลางกองวิจัยฯ)")
      const bareEmail = emailParts[i].replace(/\s*\([^)]*\)\s*$/, '').trim();
      if (!emailRe.test(bareEmail)) {
        return err_(
          'VALIDATION_ERROR',
          'รูปแบบอีเมลไม่ถูกต้อง: ' + emailParts[i],
          'Invalid email format: ' + emailParts[i]
        );
      }
    }
  }

  let recRawList = [];
  if (Array.isArray(p.recommendedCategories)) {
    recRawList = p.recommendedCategories;
  } else if (typeof p.recommendedCategories === 'string' && p.recommendedCategories.trim()) {
    recRawList = p.recommendedCategories.split(/[,;|]+/);
  }

  const mainCatName = mainCatDef ? mainCatDef.nameTh : '';
  const recCategories = [];
  for (let i = 0; i < recRawList.length; i++) {
    const def = resolveCategoryDef_(recRawList[i]);
    if (def && def.nameTh !== mainCatName && recCategories.indexOf(def.nameTh) === -1) {
      recCategories.push(def.nameTh);
    }
  }

  return {
    ok: true,
    record: {
      fullName: fullName,
      faculty: faculty,
      department: department,
      position: position,
      expertise: expertise,
      works: works,
      mainCategory: mainCatName,
      recommendedCategories: recCategories,
      education: education,
      email: email,
      phone: phone,
      profileUrl: profileUrl,
      photoUrl: photoUrl
    }
  };
}

function buildExpertRecordObject_(id, data, updatedAt) {
  const catOrderMap = {};
  CATEGORY_DEFS.forEach(function (c) { catOrderMap[c.nameTh] = c.order; });

  const allCats = [data.mainCategory].concat(data.recommendedCategories || []).filter(Boolean);
  const uniqueCats = [];
  allCats.forEach(function (c) {
    if (uniqueCats.indexOf(c) === -1) uniqueCats.push(c);
  });
  uniqueCats.sort(function (a, b) { return (catOrderMap[a] || 99) - (catOrderMap[b] || 99); });

  const recCats = (data.recommendedCategories || [])
    .filter(function (c) { return c && c !== data.mainCategory; })
    .sort(function (a, b) { return (catOrderMap[a] || 99) - (catOrderMap[b] || 99); });

  const photoUrl = cleanOptionalField_(data.photoUrl);

  return {
    id: id,
    fullName: data.fullName,
    faculty: data.faculty,
    department: data.department,
    position: data.position,
    expertise: data.expertise,
    works: data.works,
    mainCategory: data.mainCategory,
    categories: uniqueCats,
    recommendedCategories: recCats,
    education: data.education,
    email: data.email,
    phone: data.phone,
    profileUrl: data.profileUrl,
    photoUrl: photoUrl,
    speakerTier: classifySpeakerTier_(data.works),
    updatedAt: updatedAt
  };
}

function buildTargetCategoryRoleMap_(expert) {
  const map = {};
  const mainDef = resolveCategoryDef_(expert.mainCategory);
  if (mainDef) {
    map[mainDef.sheetName] = ROLE_PRIMARY;
  }
  (expert.recommendedCategories || []).forEach(function (recName) {
    const def = resolveCategoryDef_(recName);
    if (def && !map[def.sheetName]) {
      map[def.sheetName] = ROLE_RECOMMENDED;
    }
  });
  return map;
}

function resolveCategoryDef_(input) {
  const raw = String(input || '').trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  for (let i = 0; i < CATEGORY_DEFS.length; i++) {
    const c = CATEGORY_DEFS[i];
    if (
      c.nameTh === raw ||
      c.sheetName === raw ||
      c.code.toLowerCase() === lower ||
      c.nameEn.toLowerCase() === lower
    ) {
      return c;
    }
  }
  return null;
}

function getMaxNumericExpertId_(snapshot) {
  let maxNum = 0;
  snapshot.experts.forEach(function (ex) {
    const m = /^UBU-EXP-(\d+)$/.exec(String(ex.id || '').trim());
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
  });
  return maxNum;
}

function generateNextExpertId_(snapshot) {
  return formatExpertId_(getMaxNumericExpertId_(snapshot) + 1);
}

function formatExpertId_(num) {
  return 'UBU-EXP-' + String(num).padStart(4, '0');
}

function getSpreadsheet_() {
  const id = String(SPREADSHEET_ID || '').trim();
  if (id && id !== '<YOUR_SPREADSHEET_ID>') {
    return SpreadsheetApp.openById(id);
  }
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) {
    throw new Error('SPREADSHEET_ID is not configured and no active bound spreadsheet was found.');
  }
  return active;
}

function getRequiredSheet_(ss, name) {
  const s = ss.getSheetByName(name);
  if (!s) throw new Error('Required worksheet not found: ' + name);
  return s;
}

function ensureSheetCapacity_(sheet, minRows, minCols) {
  const curMaxRows = sheet.getMaxRows();
  if (curMaxRows < minRows) {
    sheet.insertRowsAfter(curMaxRows, minRows - curMaxRows);
  }
  const curMaxCols = sheet.getMaxColumns ? sheet.getMaxColumns() : MASTER_COL_COUNT;
  if (curMaxCols < minCols && sheet.insertColumnsAfter) {
    sheet.insertColumnsAfter(curMaxCols, minCols - curMaxCols);
  }
}

function ensureHiddenSystemColumns_(sheet, startCol, numCols) {
  try {
    sheet.hideColumns(startCol, numCols);
  } catch (e) {
    Logger.log('hideColumns warning: ' + e.message);
  }
}

function isBannerRow_(colA, colB) {
  return String(colA || '').trim().indexOf('▸') === 0 && !cleanText_(colB);
}

function cleanText_(val) {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

function cleanOptionalField_(val) {
  const s = cleanText_(val);
  if (!s || s === '-' || s === '—' || s === '–') return '';
  return s;
}

function makeDuplicateKey_(fullName, faculty) {
  return String(fullName || '').trim().toLowerCase().replace(/\s+/g, ' ') +
    '||' +
    String(faculty || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function extractOrigin_(url) {
  const m = /^(https?:\/\/[^\/\s]+)/i.exec(String(url || '').trim());
  return m ? m[1] : '';
}

function compareThai_(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  try {
    return sa.localeCompare(sb, 'th');
  } catch (e) {
    return sa < sb ? -1 : (sa > sb ? 1 : 0);
  }
}

function nowIso_() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function ok_(data, meta) {
  const res = { ok: true, data: data };
  if (meta) res.meta = meta;
  return res;
}

function err_(errorCode, messageTh, messageEn, details) {
  const res = {
    ok: false,
    errorCode: errorCode || 'SERVER_ERROR',
    message: messageTh || messageEn || 'เกิดข้อผิดพลาดในระบบ',
    messageTh: messageTh || 'เกิดข้อผิดพลาดในระบบ',
    messageEn: messageEn || 'Internal server error'
  };
  if (details) res.details = details;
  return res;
}
