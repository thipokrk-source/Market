/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Stall, Merchant, Attendance, LineConfig } from './types';

export const INITIAL_STALLS: Stall[] = [
  // Zone A - Fresh Food & Fruits (อาหารสดและผลไม้)
  { id: 'st-a01', number: 'A01', zone: 'อาหารสด / ผักผลไม้', sizeSqm: 12, rentPrice: 150, rentType: 'daily', status: 'occupied', merchantId: 'm-01' },
  { id: 'st-a02', number: 'A02', zone: 'อาหารสด / ผักผลไม้', sizeSqm: 12, rentPrice: 150, rentType: 'daily', status: 'occupied', merchantId: 'm-02' },
  { id: 'st-a03', number: 'A03', zone: 'อาหารสด / ผักผลไม้', sizeSqm: 16, rentPrice: 200, rentType: 'daily', status: 'occupied', merchantId: 'm-03' },
  { id: 'st-a04', number: 'A04', zone: 'อาหารสด / ผักผลไม้', sizeSqm: 16, rentPrice: 200, rentType: 'daily', status: 'vacant' },
  { id: 'st-a05', number: 'A05', zone: 'อาหารสด / ผักผลไม้', sizeSqm: 20, rentPrice: 250, rentType: 'daily', status: 'vacant' },

  // Zone B - Ready-to-eat & Food Court (อาหารสำเร็จรูป / ฟู้ดคอร์ท)
  { id: 'st-b01', number: 'B01', zone: 'อาหารปรุงสำเร็จ', sizeSqm: 9, rentPrice: 120, rentType: 'daily', status: 'occupied', merchantId: 'm-04' },
  { id: 'st-b02', number: 'B02', zone: 'อาหารปรุงสำเร็จ', sizeSqm: 9, rentPrice: 120, rentType: 'daily', status: 'occupied', merchantId: 'm-05' },
  { id: 'st-b03', number: 'B03', zone: 'อาหารปรุงสำเร็จ', sizeSqm: 12, rentPrice: 3500, rentType: 'monthly', status: 'occupied', merchantId: 'm-06' },
  { id: 'st-b04', number: 'B04', zone: 'อาหารปรุงสำเร็จ', sizeSqm: 12, rentPrice: 3500, rentType: 'monthly', status: 'vacant' },
  { id: 'st-b05', number: 'B05', zone: 'อาหารปรุงสำเร็จ', sizeSqm: 15, rentPrice: 4500, rentType: 'monthly', status: 'occupied', merchantId: 'm-07' },

  // Zone C - Clothing & General (เสื้อผ้าและสินค้าทั่วไป)
  { id: 'st-c01', number: 'C01', zone: 'เสื้อผ้า / แฟชั่น', sizeSqm: 15, rentPrice: 4000, rentType: 'monthly', status: 'occupied', merchantId: 'm-08' },
  { id: 'st-c02', number: 'C02', zone: 'เสื้อผ้า / แฟชั่น', sizeSqm: 15, rentPrice: 4000, rentType: 'monthly', status: 'occupied', merchantId: 'm-09' },
  { id: 'st-c03', number: 'C03', zone: 'เสื้อผ้า / แฟชั่น', sizeSqm: 18, rentPrice: 5000, rentType: 'monthly', status: 'vacant' },
  { id: 'st-c04', number: 'C04', zone: 'กิ๊ฟช็อป / เบ็ดเตล็ด', sizeSqm: 10, rentPrice: 3000, rentType: 'monthly', status: 'occupied', merchantId: 'm-10' },

  // Zone D - Big Shops / Yearly Rent (ร้านค้าขนาดใหญ่ / สัญญารายปี)
  { id: 'st-d01', number: 'D01', zone: 'มินิมาร์ท / ร้านหลัก', sizeSqm: 50, rentPrice: 48000, rentType: 'yearly', status: 'occupied', merchantId: 'm-11' },
  { id: 'st-d02', number: 'D02', zone: 'คลินิก / สปาแผงใหญ่', sizeSqm: 60, rentPrice: 60000, rentType: 'yearly', status: 'vacant' }
];

export const INITIAL_MERCHANTS: Merchant[] = [
  { id: 'm-01', name: 'ป้าจิตต์ แกงกะทิใต้', phone: '081-234-5678', stallId: 'st-a01', startDate: '2026-01-10', depositAmount: 1000 },
  { id: 'm-02', name: 'ลุงสมคิด ไก่ย่างเขาสวนกวาง', phone: '082-987-6543', stallId: 'st-a02', startDate: '2026-02-01', depositAmount: 1000 },
  { id: 'm-03', name: 'เจ๊วรรณ ทุเรียนระยองหมอนทอง', phone: '089-555-4321', stallId: 'st-a03', startDate: '2026-03-15', depositAmount: 1500 },
  { id: 'm-04', name: 'บังดอน ข้าวหมกไก่ฮาลาล', phone: '085-111-2233', stallId: 'st-b01', startDate: '2026-04-01', depositAmount: 800 },
  { id: 'm-05', name: 'พี่นุช ก๋วยเตี๋ยวเรืออยุธยา', phone: '086-444-5556', stallId: 'st-b02', startDate: '2026-04-10', depositAmount: 800 },
  { id: 'm-06', name: 'อาเปีย ติ่มซำแผงติดแอร์', phone: '088-777-8899', stallId: 'st-b03', startDate: '2026-01-05', depositAmount: 7000 },
  { id: 'm-07', name: 'เจ๊หมวย ร้านน้ำชาและกาแฟโบราณ', phone: '083-999-0000', stallId: 'st-b05', startDate: '2026-01-15', depositAmount: 9000 },
  { id: 'm-08', name: 'น้องกิ๊ฟ เสื้อผ้าแฟชั่นวัยรุ่น', phone: '061-222-3344', stallId: 'st-c01', startDate: '2026-02-20', depositAmount: 8000 },
  { id: 'm-09', name: 'เฮียสมชาย รองเท้าชายหญิงราคาถูก', phone: '062-888-9900', stallId: 'st-c02', startDate: '2026-03-01', depositAmount: 8000 },
  { id: 'm-10', name: 'ป้าอ้อย อุปกรณ์โทรศัพท์มือถือ', phone: '065-444-1122', stallId: 'st-c04', startDate: '2026-05-01', depositAmount: 6000 },
  { id: 'm-11', name: 'สมาคมมินิมาร์ท ชุมชน', phone: '02-555-5555', stallId: 'st-d01', startDate: '2025-12-01', depositAmount: 96000 }
];

// Helper to generate past dates
const getDateOffset = (offset: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return d.toISOString().split('T')[0];
};

export const INITIAL_ATTENDANCE: Attendance[] = [
  // Today's Checkins (getDateOffset(0))
  { id: 'att-t-01', date: getDateOffset(0), stallId: 'st-a01', merchantId: 'm-01', isPresent: true, paymentStatus: 'paid', amountPaid: 150 },
  { id: 'att-t-02', date: getDateOffset(0), stallId: 'st-a02', merchantId: 'm-02', isPresent: true, paymentStatus: 'paid', amountPaid: 150 },
  { id: 'att-t-03', date: getDateOffset(0), stallId: 'st-a03', merchantId: 'm-03', isPresent: true, paymentStatus: 'pending', amountPaid: 0 },
  { id: 'att-t-04', date: getDateOffset(0), stallId: 'st-b01', merchantId: 'm-04', isPresent: true, paymentStatus: 'paid', amountPaid: 120 },
  { id: 'att-t-05', date: getDateOffset(0), stallId: 'st-b02', merchantId: 'm-05', isPresent: false, paymentStatus: 'unpaid', amountPaid: 0 },
  // Monthly-yearly stalls are pre-paid/managed with rent period checks, but record attendance
  { id: 'att-t-06', date: getDateOffset(0), stallId: 'st-b03', merchantId: 'm-06', isPresent: true, paymentStatus: 'paid', amountPaid: 3500 / 30 }, // normalized daily equivalent for chart display
  { id: 'att-t-07', date: getDateOffset(0), stallId: 'st-b05', merchantId: 'm-07', isPresent: true, paymentStatus: 'paid', amountPaid: 4500 / 30 },
  { id: 'att-t-08', date: getDateOffset(0), stallId: 'st-c01', merchantId: 'm-08', isPresent: true, paymentStatus: 'paid', amountPaid: 4000 / 30 },
  { id: 'att-t-09', date: getDateOffset(0), stallId: 'st-c02', merchantId: 'm-09', isPresent: true, paymentStatus: 'paid', amountPaid: 4000 / 30 },
  { id: 'att-t-10', date: getDateOffset(0), stallId: 'st-c04', merchantId: 'm-10', isPresent: false, paymentStatus: 'unpaid', amountPaid: 0 },
  { id: 'att-t-11', date: getDateOffset(0), stallId: 'st-d01', merchantId: 'm-11', isPresent: true, paymentStatus: 'paid', amountPaid: 48000 / 365 },

  // Yesterday's Checkins (getDateOffset(1))
  { id: 'att-y-01', date: getDateOffset(1), stallId: 'st-a01', merchantId: 'm-01', isPresent: true, paymentStatus: 'paid', amountPaid: 150 },
  { id: 'att-y-02', date: getDateOffset(1), stallId: 'st-a02', merchantId: 'm-02', isPresent: true, paymentStatus: 'paid', amountPaid: 150 },
  { id: 'att-y-03', date: getDateOffset(1), stallId: 'st-a03', merchantId: 'm-03', isPresent: true, paymentStatus: 'paid', amountPaid: 200 },
  { id: 'att-y-04', date: getDateOffset(1), stallId: 'st-b01', merchantId: 'm-04', isPresent: true, paymentStatus: 'paid', amountPaid: 120 },
  { id: 'att-y-05', date: getDateOffset(1), stallId: 'st-b02', merchantId: 'm-05', isPresent: true, paymentStatus: 'paid', amountPaid: 120 },
  { id: 'att-y-06', date: getDateOffset(1), stallId: 'st-b03', merchantId: 'm-06', isPresent: true, paymentStatus: 'paid', amountPaid: 3500 / 30 },
  { id: 'att-y-07', date: getDateOffset(1), stallId: 'st-b05', merchantId: 'm-07', isPresent: true, paymentStatus: 'paid', amountPaid: 4500 / 30 },
  { id: 'att-y-08', date: getDateOffset(1), stallId: 'st-c01', merchantId: 'm-08', isPresent: false, paymentStatus: 'unpaid', amountPaid: 0 },
  { id: 'att-y-09', date: getDateOffset(1), stallId: 'st-c02', merchantId: 'm-09', isPresent: true, paymentStatus: 'paid', amountPaid: 4000 / 30 },
  { id: 'att-y-10', date: getDateOffset(1), stallId: 'st-c04', merchantId: 'm-10', isPresent: true, paymentStatus: 'paid', amountPaid: 3000 / 30 },
  { id: 'att-y-11', date: getDateOffset(1), stallId: 'st-d01', merchantId: 'm-11', isPresent: true, paymentStatus: 'paid', amountPaid: 48000 / 365 },

  // Offset 2 days ago (getDateOffset(2))
  { id: 'att-2-01', date: getDateOffset(2), stallId: 'st-a01', merchantId: 'm-01', isPresent: true, paymentStatus: 'paid', amountPaid: 150 },
  { id: 'att-2-02', date: getDateOffset(2), stallId: 'st-a02', merchantId: 'm-02', isPresent: true, paymentStatus: 'paid', amountPaid: 150 },
  { id: 'att-2-03', date: getDateOffset(2), stallId: 'st-a03', merchantId: 'm-03', isPresent: false, paymentStatus: 'unpaid', amountPaid: 0 },
  { id: 'att-2-04', date: getDateOffset(2), stallId: 'st-b01', merchantId: 'm-04', isPresent: true, paymentStatus: 'paid', amountPaid: 120 },
  { id: 'att-2-05', date: getDateOffset(2), stallId: 'st-b02', merchantId: 'm-05', isPresent: true, paymentStatus: 'paid', amountPaid: 120 },
  { id: 'att-2-06', date: getDateOffset(2), stallId: 'st-b03', merchantId: 'm-06', isPresent: true, paymentStatus: 'paid', amountPaid: 150 },
  
  // Offset 3 days ago (getDateOffset(3))
  { id: 'att-3-01', date: getDateOffset(3), stallId: 'st-a01', merchantId: 'm-01', isPresent: true, paymentStatus: 'paid', amountPaid: 150 },
  { id: 'att-3-02', date: getDateOffset(3), stallId: 'st-a02', merchantId: 'm-02', isPresent: true, paymentStatus: 'paid', amountPaid: 150 },
  { id: 'att-3-03', date: getDateOffset(3), stallId: 'st-a03', merchantId: 'm-03', isPresent: true, paymentStatus: 'paid', amountPaid: 200 },
  { id: 'att-3-04', date: getDateOffset(3), stallId: 'st-b01', merchantId: 'm-04', isPresent: true, paymentStatus: 'paid', amountPaid: 120 },
  
  // Offset 4 days ago (getDateOffset(4))
  { id: 'att-4-01', date: getDateOffset(4), stallId: 'st-a01', merchantId: 'm-01', isPresent: true, paymentStatus: 'paid', amountPaid: 150 },
  { id: 'att-4-02', date: getDateOffset(4), stallId: 'st-a02', merchantId: 'm-02', isPresent: false, paymentStatus: 'unpaid', amountPaid: 0 },
  { id: 'att-4-03', date: getDateOffset(4), stallId: 'st-a03', merchantId: 'm-03', isPresent: true, paymentStatus: 'paid', amountPaid: 200 },
  
  // Offset 5 days ago (getDateOffset(5))
  { id: 'att-5-01', date: getDateOffset(5), stallId: 'st-a01', merchantId: 'm-01', isPresent: true, paymentStatus: 'paid', amountPaid: 150 },
  { id: 'att-5-02', date: getDateOffset(5), stallId: 'st-a02', merchantId: 'm-02', isPresent: true, paymentStatus: 'paid', amountPaid: 150 },
  { id: 'att-5-03', date: getDateOffset(5), stallId: 'st-a03', merchantId: 'm-03', isPresent: true, paymentStatus: 'paid', amountPaid: 200 }
];

export const INITIAL_LINE_CONFIG: LineConfig = {
  token: '',
  isEnabled: false,
  marketName: 'ตลาดนัดรวมใจ'
};
