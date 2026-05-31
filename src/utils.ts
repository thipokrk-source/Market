/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Stall, Merchant, Attendance } from './types';

/**
 * Format currency in Thai Baht
 */
export function formatBaht(amount: number): string {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
}

/**
 * Format date to a readable Thai string
 * e.g., 31 พ.ค. 2569
 */
export function formatThaiDate(dateString: string, abbreviate = true): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;

  const monthsFull = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];
  
  const monthsAbbr = [
    'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
    'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
  ];

  const day = date.getDate();
  const monthIndex = date.getMonth();
  const yearBE = date.getFullYear() + 543; // convert AD to BE for Thailand

  const month = abbreviate ? monthsAbbr[monthIndex] : monthsFull[monthIndex];
  return `${day} ${month} ${yearBE}`;
}

/**
 * Generate and download an Excel-friendly CSV file
 * Includes \uFEFF Byte Order Mark (BOM) to force Excel to open it correctly as UTF-8
 */
export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  try {
    // Sanitize values to handle commas and double quotes correctly
    const formattedRows = rows.map(row => 
      row.map(val => {
        const strVal = val === null || val === undefined ? '' : String(val);
        // If it contains double quotes, commas, or newlines, wrap in quotes and escape internal quotes
        if (strVal.includes('"') || strVal.includes(',') || strVal.includes('\n')) {
          return `"${strVal.replace(/"/g, '""')}"`;
        }
        return strVal;
      }).join(',')
    );

    // Add UTF-8 Byte Order Mark (BOM) to let Excel know it is UTF-8 encoded
    const csvContent = '\uFEFF' + [headers.join(','), ...formattedRows].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.href = url;
    link.setAttribute('download', `${filename}.csv`);
    link.style.display = 'none';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    return true;
  } catch (err) {
    console.error('Error exporting CSV:', err);
    return false;
  }
}

/**
 * Formats standard rent cycles for display
 */
export function translateRentType(rentType: string): string {
  switch (rentType) {
    case 'daily': return 'รายวัน';
    case 'monthly': return 'รายเดือน';
    case 'yearly': return 'รายปี';
    default: return rentType;
  }
}
