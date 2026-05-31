/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Stall, Merchant, Attendance, LineConfig, RentCycle } from './types';

// Standard Google Apps Script Database Code Template we provide to the user
export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * Google Sheets Database Proxy for Market Rent Tracker
 * Paste this script into your Google Spreadsheet: Extension -> Apps Script
 * Deploy as a NEW WEB APP: Execute as "Me", Anyone has access
 */

function doGet(e) {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  var data = {};
  
  // Stalls Sheet (supports "Seller" or "stalls")
  var stallsSheet = spreadsheet.getSheetByName("Seller") || spreadsheet.getSheetByName("stalls");
  if (stallsSheet) {
    data.stalls = getSheetRowsAsObjects(stallsSheet);
  } else {
    data.stalls = [];
  }
  
  // Merchants Sheet (supports "Seller profile" or "merchants")
  var merchantsSheet = spreadsheet.getSheetByName("Seller profile") || spreadsheet.getSheetByName("merchants");
  if (merchantsSheet) {
    data.merchants = getSheetRowsAsObjects(merchantsSheet);
  } else {
    data.merchants = [];
  }
  
  // Attendance Sheet (supports "Attendance" or "attendance")
  var attendanceSheet = spreadsheet.getSheetByName("Attendance") || spreadsheet.getSheetByName("attendance");
  if (attendanceSheet) {
    data.attendance = getSheetRowsAsObjects(attendanceSheet);
  } else {
    data.attendance = [];
  }
  
  // LineConfig Sheet
  var configSheet = spreadsheet.getSheetByName("config");
  if (configSheet) {
    var configRows = getSheetRowsAsObjects(configSheet);
    data.lineConfig = configRows.length > 0 ? configRows[0] : null;
  } else {
    data.lineConfig = null;
  }
  
  return ContentService.createTextOutput(JSON.stringify({ success: true, data: data }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    
    var hasSeller = spreadsheet.getSheetByName("Seller");
    var hasSellerProfile = spreadsheet.getSheetByName("Seller profile");
    var hasAttendance = spreadsheet.getSheetByName("Attendance");
    
    var stallsSheetName = hasSeller ? "Seller" : (spreadsheet.getSheetByName("stalls") ? "stalls" : "Seller");
    var merchantsSheetName = hasSellerProfile ? "Seller profile" : (spreadsheet.getSheetByName("merchants") ? "merchants" : "Seller profile");
    var attendanceSheetName = hasAttendance ? "Attendance" : (spreadsheet.getSheetByName("attendance") ? "attendance" : "Attendance");

    if (payload.stalls) {
      if (stallsSheetName === "Seller") {
        writeObjectsToSheet(spreadsheet, "Seller", payload.stalls, [
          "Create date", "number (เลขที่แผง)", "zone (โซนตลาด)", "sizeSqm (ขนาด ตร.ม.)", "rentPrice (ราคาเช่า)", "rentType (daily / monthly / yearly)", "Modify date"
        ]);
      } else {
        writeObjectsToSheet(spreadsheet, "stalls", payload.stalls, [
          "id", "number", "zone", "sizeSqm", "rentPrice", "rentType", "status", "merchantId"
        ]);
      }
    }
    
    if (payload.merchants) {
      if (merchantsSheetName === "Seller profile") {
        writeObjectsToSheet(spreadsheet, "Seller profile", payload.merchants, [
          "Create date", "name (ชื่อแม่ค้า)", "phone (เบอร์ติดต่อ)", "stallNumber (เลขที่แผง)", "startDate (วันที่เริ่มสัญญา)", "depositAmount", "Modify date"
        ]);
      } else {
        writeObjectsToSheet(spreadsheet, "merchants", payload.merchants, [
          "id", "name", "phone", "stallId", "startDate", "depositAmount"
        ]);
      }
    }
    
    if (payload.attendance) {
      if (attendanceSheetName === "Attendance") {
        writeObjectsToSheet(spreadsheet, "Attendance", payload.attendance, [
          "Create Date", "แผงค้า", "ชื่อแม่ค้า", "เช็คชื่อ", "การเงินประจำวัน", "จำนวนชำระ", "Modify Date"
        ]);
      } else {
        writeObjectsToSheet(spreadsheet, "attendance", payload.attendance, [
          "id", "date", "stallId", "merchantId", "isPresent", "paymentStatus", "amountPaid", "note"
        ]);
      }
    }
    
    if (payload.lineConfig) {
      writeObjectsToSheet(spreadsheet, "config", [payload.lineConfig], [
        "token", "isEnabled", "marketName"
      ]);
    }
    
    return ContentService.createTextOutput(JSON.stringify({ success: true, message: "Synced successfully" }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function getSheetRowsAsObjects(sheet) {
  var range = sheet.getDataRange();
  var values = range.getValues();
  if (values.length <= 1) return [];
  
  var headers = values[0];
  var list = [];
  
  for (var r = 1; r < values.length; r++) {
    var obj = {};
    var row = values[r];
    var hasData = false;
    
    for (var c = 0; c < headers.length; c++) {
      var headerVal = headers[c];
      var rawVal = row[c];
      
      if (rawVal !== "" && rawVal !== null && rawVal !== undefined) {
        hasData = true;
      }
      
      // Parse Boolean/Numbers automatically
      if (rawVal === "true") rawVal = true;
      else if (rawVal === "false") rawVal = false;
      else if (!isNaN(rawVal) && rawVal !== "" && typeof rawVal === "string") {
        rawVal = Number(rawVal);
      }
      
      obj[headerVal] = rawVal;
    }
    
    if (hasData) {
      list.push(obj);
    }
  }
  
  return list;
}

function writeObjectsToSheet(spreadsheet, name, objects, headers) {
  var sheet = spreadsheet.getSheetByName(name);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(name);
  } else {
    sheet.clear();
  }
  
  // Set headers
  sheet.appendRow(headers);
  if (!objects || objects.length === 0) return;
  
  var rows = [];
  for (var i = 0; i < objects.length; i++) {
    var obj = objects[i];
    var row = [];
    for (var h = 0; h < headers.length; h++) {
      var val = obj[headers[h]];
      if (val === undefined || val === null) {
        row.push("");
      } else {
        row.push(String(val));
      }
    }
    rows.push(row);
  }
  
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
}
`;

/**
 * Fetch database contents from Google Apps Script endpoint
 */
export async function fetchGoogleSheetsDatabase(scriptUrl: string) {
  if (!scriptUrl) throw new Error('กรุณาระบุ Google Apps Script Web App URL');
  
  const response = await fetch(scriptUrl, {
    method: 'GET',
    mode: 'cors',
    redirect: 'follow'
  });
  
  if (!response.ok) {
    throw new Error(`เชื่อมต่อไม่สำเร็จ: HTTP ${response.status}`);
  }
  
  const payload = await response.json();
  if (!payload.success) {
    throw new Error(payload.error || 'ดึงรายละเอียดข้อมูลผิดพลาด');
  }
  
  const rawData = payload.data || {};
  
  // 1. Map Merchants first so we can link them to Stalls
  const merchants: Merchant[] = (rawData.merchants || []).map((row: any, index: number) => {
    const nameKey = row['name (ชื่อแม่ค้า)'] !== undefined ? 'name (ชื่อแม่ค้า)' : 'name';
    const phoneKey = row['phone (เบอร์ติดต่อ)'] !== undefined ? 'phone (เบอร์ติดต่อ)' : 'phone';
    const stallNumKey = row['stallNumber (เลขที่แผง)'] !== undefined ? 'stallNumber (เลขที่แผง)' : 'stallNumber';
    const startDateKey = row['startDate (วันที่เริ่มสัญญา)'] !== undefined ? 'startDate (วันที่เริ่มสัญญา)' : 'startDate';
    const depositKey = row['depositAmount'] !== undefined ? 'depositAmount' : 'depositAmount';
    
    const name = String(row[nameKey] || '').trim();
    const phone = String(row[phoneKey] || '').trim();
    const stallNumber = String(row[stallNumKey] || '').trim();
    const stallId = row.stallId || `st-${stallNumber.toLowerCase()}`;
    
    let startDate = '';
    const rawDate = row[startDateKey];
    if (rawDate) {
      try {
        const parsed = new Date(rawDate);
        if (!isNaN(parsed.getTime())) {
          startDate = parsed.toISOString().split('T')[0];
        } else {
          // Parse DD/MM/YYYY
          const parts = String(rawDate).trim().split('/');
          if (parts.length === 3) {
            startDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
          } else {
            startDate = String(rawDate).trim();
          }
        }
      } catch (e) {
        startDate = String(rawDate).trim();
      }
    }
    
    const depositAmount = Number(row[depositKey]) || 0;
    const id = row.id || `m-${stallNumber.toLowerCase()}`;
    
    return {
      id,
      name,
      phone,
      stallId,
      startDate,
      depositAmount
    };
  });
  
  // 2. Map Stalls
  const stalls: Stall[] = (rawData.stalls || []).map((row: any, index: number) => {
    const numberKey = row['number (เลขที่แผง)'] !== undefined ? 'number (เลขที่แผง)' : 'number';
    const zoneKey = row['zone (โซนตลาด)'] !== undefined ? 'zone (โซนตลาด)' : 'zone';
    const sizeKey = row['sizeSqm (ขนาด ตร.ม.)'] !== undefined ? 'sizeSqm (ขนาด ตร.ม.)' : 'sizeSqm';
    const rentPriceKey = row['rentPrice (ราคาเช่า)'] !== undefined ? 'rentPrice (ราคาเช่า)' : 'rentPrice';
    const rentTypeKey = row['rentType (daily / monthly / yearly)'] !== undefined ? 'rentType (daily / monthly / yearly)' : 'rentType';
    
    const number = String(row[numberKey] || '').trim();
    const id = row.id || `st-${number.toLowerCase()}`;
    const zone = String(row[zoneKey] || 'ทั่วไป');
    const sizeSqm = Number(row[sizeKey]) || 0;
    const rentPrice = Number(row[rentPriceKey]) || 0;
    let rentType: RentCycle = 'daily';
    const rawRentType = String(row[rentTypeKey] || '').toLowerCase().trim();
    if (rawRentType === 'monthly') rentType = 'monthly';
    else if (rawRentType === 'yearly') rentType = 'yearly';
    
    return {
      id,
      number,
      zone,
      sizeSqm,
      rentPrice,
      rentType,
      status: 'vacant',
    };
  });

  // Attach occupant status
  stalls.forEach(stall => {
    const occupant = merchants.find(m => m.stallId === stall.id);
    if (occupant) {
      stall.status = 'occupied';
      stall.merchantId = occupant.id;
    }
  });

  // 3. Map Attendance
  const attendance: Attendance[] = (rawData.attendance || []).map((row: any, index: number) => {
    const createDateKey = row['Create Date'] !== undefined ? 'Create Date' : (row['date'] !== undefined ? 'date' : 'Create date');
    const stallNumKey = row['แผงค้า'] !== undefined ? 'แผงค้า' : (row['stallId'] !== undefined ? 'stallId' : 'stallNumber');
    const checkKey = row['เช็คชื่อ'] !== undefined ? 'เช็คชื่อ' : 'isPresent';
    const payStatusKey = row['การเงินประจำวัน'] !== undefined ? 'การเงินประจำวัน' : 'paymentStatus';
    const amountPaidKey = row['จำนวนชำระ'] !== undefined ? 'จำนวนชำระ' : 'amountPaid';
    
    const rawCreateDate = row[createDateKey];
    let date = '';
    if (rawCreateDate) {
      try {
        const parsed = new Date(rawCreateDate);
        if (!isNaN(parsed.getTime())) {
          date = parsed.toISOString().split('T')[0];
        } else {
          const cleanStr = String(rawCreateDate).trim();
          if (cleanStr.includes(' ')) {
            const parts = cleanStr.split(' ')[0].split('.');
            if (parts.length === 3) {
              date = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
            } else {
              // try slash
              const slashes = cleanStr.split(' ')[0].split('/');
              if (slashes.length === 3) {
                date = `${slashes[2]}-${slashes[1].padStart(2, '0')}-${slashes[0].padStart(2, '0')}`;
              } else {
                date = cleanStr.split(' ')[0];
              }
            }
          } else if (cleanStr.includes('.')) {
            const parts = cleanStr.split('.');
            if (parts.length === 3) {
              date = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
            } else {
              date = cleanStr;
            }
          } else if (cleanStr.includes('/')) {
            const parts = cleanStr.split('/');
            if (parts.length === 3) {
              date = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
            } else {
              date = cleanStr;
            }
          } else {
            date = cleanStr;
          }
        }
      } catch (e) {
        date = String(rawCreateDate).trim();
      }
    }
    
    const stallNumber = String(row[stallNumKey] || '').trim();
    const stallId = row.stallId || `st-${stallNumber.toLowerCase()}`;
    
    // Find matching merchant ID
    const occupant = merchants.find(m => m.stallId === stallId);
    const merchantId = occupant ? occupant.id : `m-${stallNumber.toLowerCase()}`;
    
    const isPresent = row[checkKey] === 'มา' || row[checkKey] === true || row[checkKey] === 'true' || String(row[checkKey]).toLowerCase() === 'present';
    
    let paymentStatus: 'paid' | 'unpaid' | 'pending' = 'pending';
    const rawPayVal = String(row[payStatusKey] || '').trim().toLowerCase();
    if (rawPayVal === 'จ่ายแล้ว' || rawPayVal === 'paid') {
      paymentStatus = 'paid';
    } else if (rawPayVal === 'ยังไม่จ่าย' || rawPayVal === 'ค้างจ่าย' || rawPayVal === 'ค้างชำระ' || rawPayVal === 'unpaid') {
      paymentStatus = 'unpaid';
    }
    
    const amountPaid = Number(row[amountPaidKey]) || 0;
    const id = row.id || `att-${stallNumber.toLowerCase()}-${date || index}`;
    
    return {
      id,
      date,
      stallId,
      merchantId,
      isPresent,
      paymentStatus,
      amountPaid,
      note: row.note || ''
    };
  });
  
  // 4. Map LineConfig
  let lineConfig: LineConfig = { token: '', isEnabled: false, marketName: 'ตลาดนัดรวมใจ' };
  if (rawData.lineConfig) {
    lineConfig = {
      token: String(rawData.lineConfig.token || ''),
      isEnabled: rawData.lineConfig.isEnabled === true || rawData.lineConfig.isEnabled === 'true',
      marketName: String(rawData.lineConfig.marketName || 'ตลาดนัดรวมใจ'),
    };
  }
  
  return {
    stalls,
    merchants,
    attendance,
    lineConfig
  };
}

/**
 * Push database changes to Google Apps Script endpoint
 */
export async function pushGoogleSheetsDatabase(
  scriptUrl: string,
  rawPayload: {
    stalls: Stall[];
    merchants: Merchant[];
    attendance: Attendance[];
    lineConfig: LineConfig;
  }
) {
  if (!scriptUrl) throw new Error('กรุณาระบุ Google Apps Script Web App URL');
  
  const now = new Date();
  
  const formatThaiDate = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`; // DD/MM/YYYY
    }
    return dateStr;
  };
  
  const formatDateTime = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  
  const timestampStr = formatDateTime(now);
  
  // Map stalls with dual fields support
  const mappedStalls = rawPayload.stalls.map(s => {
    return {
      // Standard English keys (fallback for raw stalls sheet)
      id: s.id,
      number: s.number,
      zone: s.zone,
      sizeSqm: s.sizeSqm,
      rentPrice: s.rentPrice,
      rentType: s.rentType,
      status: s.status,
      merchantId: s.merchantId || '',
      
      // Thai / Localized keys for "Seller" sheet
      "Create date": timestampStr,
      "number (เลขที่แผง)": s.number,
      "zone (โซนตลาด)": s.zone,
      "sizeSqm (ขนาด ตร.ม.)": s.sizeSqm,
      "rentPrice (ราคาเช่า)": s.rentPrice,
      "rentType (daily / monthly / yearly)": s.rentType,
      "Modify date": timestampStr
    };
  });
  
  const mappedMerchants = rawPayload.merchants.map(m => {
    const stall = rawPayload.stalls.find(s => s.id === m.stallId);
    const stallNumber = stall ? stall.number : '';
    
    return {
      // Standard English keys
      id: m.id,
      name: m.name,
      phone: m.phone,
      stallId: m.stallId,
      startDate: m.startDate,
      
      // Thai / Localized keys for "Seller profile" sheet
      "Create date": timestampStr,
      "name (ชื่อแม่ค้า)": m.name,
      "phone (เบอร์ติดต่อ)": m.phone,
      "stallNumber (เลขที่แผง)": stallNumber,
      "startDate (วันที่เริ่มสัญญา)": formatThaiDate(m.startDate),
      "depositAmount": m.depositAmount,
      "Modify date": timestampStr
    };
  });
  
  const mappedAttendance = rawPayload.attendance.map(a => {
    const stall = rawPayload.stalls.find(s => s.id === a.stallId);
    const stallNumber = stall ? stall.number : '';
    
    const merchant = rawPayload.merchants.find(m => m.id === a.merchantId);
    const merchantName = merchant ? merchant.name : '';
    
    const checkText = a.isPresent ? 'มา' : 'ขาด';
    const payText = a.paymentStatus === 'paid' ? 'จ่ายแล้ว' : (a.paymentStatus === 'unpaid' ? 'ค้างจ่าย' : 'ค้างชำระ');
    
    const formattedDate = formatThaiDate(a.date);
    
    return {
      // Standard English keys
      id: a.id,
      date: a.date,
      stallId: a.stallId,
      merchantId: a.merchantId,
      isPresent: a.isPresent,
      paymentStatus: a.paymentStatus,
      amountPaid: a.amountPaid,
      note: a.note || '',
      
      // Thai / Localized keys for "Attendance" sheet
      "Create Date": formattedDate + " 12:00",
      "แผงค้า": stallNumber,
      "ชื่อแม่ค้า": merchantName,
      "เช็คชื่อ": checkText,
      "การเงินประจำวัน": payText,
      "จำนวนชำระ": a.amountPaid,
      "Modify Date": timestampStr
    };
  });
  
  const payload = {
    stalls: mappedStalls,
    merchants: mappedMerchants,
    attendance: mappedAttendance,
    lineConfig: rawPayload.lineConfig
  };
  
  const response = await fetch(scriptUrl, {
    method: 'POST',
    mode: 'cors',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    },
    body: JSON.stringify(payload)
  });
  
  if (!response.ok) {
    throw new Error(`ส่งข้อมูลไม่สำเร็จ: HTTP ${response.status}`);
  }
  
  const resData = await response.json();
  if (!resData.success) {
    throw new Error(resData.error || 'ส่งข้อมูลอัปเดตผิดพลาด');
  }
  
  return resData;
}

/**
 * Generate CSV Templates for stalls, merchants and attendance
 */
export function downloadStallsTemplate() {
  const headers = ['number', 'zone', 'sizeSqm', 'rentPrice', 'rentType'];
  const sampleRows = [
    ['A01', 'อาหารสด', 12, 150, 'daily'],
    ['A02', 'อาหารสด', 12, 150, 'daily'],
    ['B01', 'ผักผลไม้', 10, 120, 'daily'],
    ['B02', 'ผักผลไม้', 10, 120, 'daily'],
    ['C01', 'เสื้อผ้า', 15, 3000, 'monthly'],
    ['D01', 'ไอทีและงานฝีมือ', 20, 30000, 'yearly']
  ];
  return { headers, rows: sampleRows };
}

export function downloadMerchantsTemplate() {
  // To import a merchant, they must specify their existing stall number (e.g. A01)
  const headers = ['name', 'phone', 'stallNumber', 'startDate', 'depositAmount'];
  const sampleRows = [
    ['แม่ค้าสมศรี มีดี', '081-123-4567', 'A01', '2026-05-01', 500],
    ['เจ๊วรรณ ไก่ทอด', '089-987-6543', 'B01', '2026-05-15', 300],
    ['พ่อค้าสมคิด รองเท้าแฟชั่น', '085-777-8888', 'C01', '2026-06-01', 3000]
  ];
  return { headers, rows: sampleRows };
}

/**
 * Dynamically parse a CSV string into headers and array rows
 */
export function parseCSV(csvContent: string): { headers: string[]; rows: string[][] } {
  const lines = csvContent.split(/\r?\n/);
  if (lines.length === 0) return { headers: [], rows: [] };
  
  // Remove BOM if present
  let firstLine = lines[0];
  if (firstLine.startsWith('\uFEFF')) {
    firstLine = firstLine.slice(1);
  }
  
  const headers = parseCSVLine(firstLine);
  const rows: string[][] = [];
  
  for (let i = 1; i < lines.length; i++) {
    const rawLine = lines[i].trim();
    if (!rawLine) continue; // Skip empty rows
    
    const parsedRow = parseCSVLine(rawLine);
    if (parsedRow.length > 0) {
      rows.push(parsedRow);
    }
  }
  
  return { headers, rows };
}

function parseCSVLine(line: string): string[] {
  const cells: string[] = [];
  let currentWord = '';
  let insideQuote = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      if (insideQuote && line[i + 1] === '"') {
        currentWord += '"'; // Double escaped quote
        i++;
      } else {
        insideQuote = !insideQuote; // Toggle quote state
      }
    } else if (char === ',' && !insideQuote) {
      cells.push(currentWord.trim());
      currentWord = '';
    } else {
      currentWord += char;
    }
  }
  
  cells.push(currentWord.trim());
  return cells;
}
