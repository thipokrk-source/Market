/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type RentCycle = 'daily' | 'monthly' | 'yearly';

export interface Stall {
  id: string;
  number: string;     // e.g., A01, B05
  zone: string;       // e.g., ผักผลไม้, อาหารสด, ของชำ, เสื้อผ้า
  sizeSqm: number;    // ตารางเมตร (ตรม.)
  rentPrice: number;  // ราคาค่าเช่า
  rentType: RentCycle; // รอบการชำระเงิน
  status: 'vacant' | 'occupied';
  merchantId?: string; // ID of current merchant (if occupied)
}

export interface Merchant {
  id: string;
  name: string;        // ชื่อแม่ค้า
  phone: string;       // เบอร์โทรศัพท์
  stallId: string;     // รหัสแผงค้าที่เช่า (เป็นค่าว่างได้หากเป็นแม่ค้าขาจรที่ลงทะเบียนล่วงหน้า)
  startDate: string;   // วันที่เริ่มเช่า YYYY-MM-DD
  depositAmount: number; // เงินประกันแผง (ถ้ามี)
  lineId?: string;     // ไลน์ติดต่อ ID / ลิงก์
  isCasual?: boolean;  // เป็นแม่ค้าขาจร (Walk-In) หรือไม่
}

export interface Attendance {
  id: string;
  date: string;        // YYYY-MM-DD
  stallId: string;     // รหัสแผงค้า
  merchantId: string;  // รหัสแม่ค้า
  isPresent: boolean;  // มาหรือไม่มาวันนี้
  paymentStatus: 'paid' | 'unpaid' | 'pending'; // สถานะการจ่าย
  amountPaid: number;  // ยอดเงินที่จ่ายจริง
  note?: string;       // หมายเหตุ
}

export interface LineConfig {
  token: string;
  isEnabled: boolean;
  marketName: string;
}

export interface RevenueSummary {
  totalRevenue: number;
  expectedRevenue: number;
  paidAmount: number;
  unpaidAmount: number;
  presentCount: number;
  absentCount: number;
}
