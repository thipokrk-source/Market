/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { Stall, Merchant, Attendance } from '../types';
import { formatBaht, formatThaiDate, translateRentType } from '../utils';
import { TrendingUp, Users, Home, Maximize2, CheckCircle2, XCircle, Clock, AlertCircle } from 'lucide-react';

interface DashboardProps {
  stalls: Stall[];
  merchants: Merchant[];
  attendance: Attendance[];
  onTabChange: (tab: string) => void;
  selectedDate: string;
}

export default function Dashboard({ stalls, merchants, attendance, onTabChange, selectedDate }: DashboardProps) {
  // 1. KPI Calculations
  const totalStallsCount = stalls.length;
  const occupiedStalls = stalls.filter(s => s.status === 'occupied');
  const occupiedCount = occupiedStalls.length;
  const vacantCount = totalStallsCount - occupiedCount;
  const occupancyRate = totalStallsCount > 0 ? Math.round((occupiedCount / totalStallsCount) * 100) : 0;

  const totalSqm = stalls.reduce((sum, s) => sum + s.sizeSqm, 0);

  // Filter today's attendance sessions
  const todaysAttendance = useMemo(() => {
    return attendance.filter(a => a.date === selectedDate);
  }, [attendance, selectedDate]);

  const vendorsExpected = todaysAttendance.length;
  const vendorsPresent = todaysAttendance.filter(a => a.isPresent).length;
  const attendanceRate = vendorsExpected > 0 ? Math.round((vendorsPresent / vendorsExpected) * 100) : 0;

  // Present merchants segmented by regular vs casual
  const regularPresentCount = useMemo(() => {
    return todaysAttendance.filter(a => {
      if (!a.isPresent) return false;
      const merchant = merchants.find(m => m.id === a.merchantId);
      return merchant ? !merchant.isCasual : true; // default to regular if not found
    }).length;
  }, [todaysAttendance, merchants]);

  const casualPresentCount = useMemo(() => {
    return todaysAttendance.filter(a => {
      if (!a.isPresent) return false;
      const merchant = merchants.find(m => m.id === a.merchantId);
      return merchant ? !!merchant.isCasual : false;
    }).length;
  }, [todaysAttendance, merchants]);

  // Revenue Status for Today
  const todayRevenueSummary = useMemo(() => {
    let expected = 0;
    let actualPaid = 0;
    let pending = 0;
    let unpaid = 0;

    todaysAttendance.forEach(a => {
      const stall = stalls.find(s => s.id === a.stallId);
      if (!stall) return;

      // For daily stalls, the amount is the full rent. For monthly/yearly, we calculate the pro-rated daily amount
      let dailyContribution = stall.rentPrice;
      if (stall.rentType === 'monthly') {
        dailyContribution = Math.round(stall.rentPrice / 30);
      } else if (stall.rentType === 'yearly') {
        dailyContribution = Math.round(stall.rentPrice / 365);
      }

      expected += dailyContribution;

      if (a.paymentStatus === 'paid') {
        actualPaid += a.amountPaid > 0 ? a.amountPaid : dailyContribution;
      } else if (a.paymentStatus === 'pending') {
        pending += dailyContribution;
      } else {
        unpaid += dailyContribution;
      }
    });

    return { expected, actualPaid, pending, unpaid };
  }, [todaysAttendance, stalls]);

  // Rent cycle revenue estimations
  const estimations = useMemo(() => {
    // Current locked revenue based on occupied contracts
    let dailyTotal = 0;
    let monthlyTotal = 0;
    let yearlyTotal = 0;

    occupiedStalls.forEach(stall => {
      if (stall.rentType === 'daily') {
        dailyTotal += stall.rentPrice;
      } else if (stall.rentType === 'monthly') {
        monthlyTotal += stall.rentPrice;
      } else if (stall.rentType === 'yearly') {
        yearlyTotal += stall.rentPrice;
      }
    });

    return {
      daily: dailyTotal,
      monthly: monthlyTotal,
      yearly: yearlyTotal,
      estimatedMonthlyGross: (dailyTotal * 30) + monthlyTotal + Math.round(yearlyTotal / 12)
    };
  }, [occupiedStalls]);

  // 2. Chart logic: 7-day revenue overview derived from historical attendance
  const pastDaysChartData = useMemo(() => {
    const dates: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split('T')[0]);
    }

    return dates.map(date => {
      const dayLogs = attendance.filter(a => a.date === date);
      let income = 0;
      let present = 0;
      let absent = 0;

      dayLogs.forEach(a => {
        if (a.isPresent) {
          present++;
          if (a.paymentStatus === 'paid') {
            income += a.amountPaid;
          }
        } else {
          absent++;
        }
      });

      // If no checkins on that day, make mock or 0
      return {
        date,
        label: formatThaiDate(date, true).split(' ').slice(0, 2).join(' '), // e.g. "31 พ.ค."
        income,
        present,
        absent,
        totalChecked: dayLogs.length
      };
    });
  }, [attendance]);

  const maxIncomeInChart = useMemo(() => {
    const maxVal = Math.max(...pastDaysChartData.map(d => d.income), 1000);
    return Math.ceil(maxVal / 500) * 500; // Round up for chart axis scaling
  }, [pastDaysChartData]);

  return (
    <div className="space-y-8" id="dashboard-tab">
      {/* 1. Header with date subtitle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-800">
            ภาพรวมความคืบหน้าของตลาด
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            ตลาดทั้งหมด แผงค้า รายได้เรียลไทม์ และสรุปสถานะประจำวันนี้ ({formatThaiDate(selectedDate, false)})
          </p>
        </div>
        <div className="flex items-center gap-2 self-start rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-2 text-emerald-800">
          <Clock className="h-4 w-4 text-emerald-600 animate-pulse" />
          <span className="font-mono text-sm font-medium">เก็บข้อมูล: วันนี้อัปเดตเรียลไทม์</span>
        </div>
      </div>

      {/* 2. Key Performance Cards Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Occupancy Rate */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-6 shadow-xs transition hover:shadow-md" id="kpi-occupancy">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">อัตราผู้เช่าแผง</span>
            <span className="rounded-full bg-emerald-50 p-2.5 text-emerald-600">
              <Home className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-semibold text-slate-800">{occupancyRate}%</h3>
            <p className="mt-1 text-xs text-slate-500">
              เช่าแล้ว <span className="font-semibold text-slate-700">{occupiedCount}</span> แผง · 
              ว่างอยู่ <span className="font-semibold text-emerald-600">{vacantCount}</span> แผง (จากทั้งหมด {totalStallsCount})
            </p>
          </div>
          {/* Accent progress bar */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-100">
            <div className="h-1 bg-emerald-500" style={{ width: `${occupancyRate}%` }} />
          </div>
        </div>

        {/* Card 2: Today Attendance */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-6 shadow-xs transition hover:shadow-md" id="kpi-attendance">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">การมาค้าขายวันนี้</span>
            <span className="rounded-full bg-blue-50 p-2.5 text-blue-600">
              <Users className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-semibold text-slate-800">{attendanceRate}%</h3>
            <p className="mt-1 text-xs text-slate-500">
              มา <span className="font-semibold text-emerald-600">{vendorsPresent}</span> แผง · 
              ยังไม่มา/หยุด <span className="font-semibold text-rose-500">{vendorsExpected - vendorsPresent}</span> แผง
            </p>
            <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <div className="flex flex-col">
                <span className="text-4xs font-bold text-slate-400 uppercase tracking-wide">แม่ค้าประจำ</span>
                <span className="text-slate-700 font-extrabold font-mono text-xs">{regularPresentCount} แผง</span>
              </div>
              <div className="border-l border-slate-200 h-6" />
              <div className="flex flex-col text-right">
                <span className="text-4xs font-bold text-indigo-400 uppercase tracking-wide">แม่ค้าขาจร</span>
                <span className="text-indigo-600 font-extrabold font-mono text-xs">{casualPresentCount} แผง</span>
              </div>
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-100">
            <div className="h-1 bg-blue-500" style={{ width: `${attendanceRate}%` }} />
          </div>
        </div>

        {/* Card 3: Today's Revenue */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-6 shadow-xs transition hover:shadow-md" id="kpi-revenue">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">ยอดเงินเก็บได้แล้ววันนี้</span>
            <span className="rounded-full bg-amber-50 p-2.5 text-amber-600">
              <TrendingUp className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-semibold text-slate-800">{formatBaht(todayRevenueSummary.actualPaid)}</h3>
            <p className="mt-1 text-xs text-slate-500">
              คาดการณ์วันนี้: <span className="font-medium text-slate-700">{formatBaht(todayRevenueSummary.expected)}</span> · 
              ค้างจ่าย: <span className="font-semibold text-rose-600">{formatBaht(todayRevenueSummary.unpaid)}</span>
            </p>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-100">
            <div 
              className="h-1 bg-amber-500" 
              style={{ 
                width: `${todayRevenueSummary.expected > 0 ? Math.min((todayRevenueSummary.actualPaid / todayRevenueSummary.expected) * 100, 100) : 0}%` 
              }} 
            />
          </div>
        </div>

        {/* Card 4: Monthly Projection */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-6 shadow-xs transition hover:shadow-md" id="kpi-area">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">ประมาณการรายรับ/เดือน</span>
            <span className="rounded-full bg-violet-50 p-2.5 text-violet-600">
              <Maximize2 className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-semibold text-slate-800">{formatBaht(estimations.estimatedMonthlyGross)}</h3>
            <p className="mt-1 text-xs text-slate-500">
              พื้นที่รวมจัดสรร: <span className="font-semibold text-slate-700">{totalSqm} ตร.ม.</span>
            </p>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-100">
            <div className="h-1 bg-violet-500" style={{ width: '100%' }} />
          </div>
        </div>
      </div>

      {/* 3. Analytical Chart & Operations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Side: Gorgeous custom SVG Income Trend Chart */}
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-xs lg:col-span-2" id="revenue-chart">
          <h3 className="text-lg font-medium text-slate-800">แนวโน้มรายรับรวมย้อนหลัง 7 วัน</h3>
          <p className="text-xs text-slate-500 mt-1 mb-6">สรุปข้อมูลเงินค่าเช่าตลาดที่เก็บชำระเสร็จสิ้นจากแผงค้า</p>
          
          <div className="relative h-64 w-full">
            {/* SVG implementation of bar charts to display revenue */}
            <svg className="h-full w-full" viewBox="0 0 500 200" preserveAspectRatio="none">
              {/* Grid Lines */}
              <line x1="40" y1="20" x2="480" y2="20" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="40" y1="60" x2="480" y2="60" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="40" y1="100" x2="480" y2="100" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="40" y1="140" x2="480" y2="140" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="40" y1="170" x2="480" y2="170" stroke="#cbd5e1" strokeWidth="1.5" />

              {/* Y Axis text label markers */}
              <text x="35" y="24" textAnchor="end" fontSize="9" fill="#94a3b8" fontFamily="monospace">
                {maxIncomeInChart}
              </text>
              <text x="35" y="64" textAnchor="end" fontSize="9" fill="#94a3b8" fontFamily="monospace">
                {Math.round(maxIncomeInChart * 0.75)}
              </text>
              <text x="35" y="104" textAnchor="end" fontSize="9" fill="#94a3b8" fontFamily="monospace">
                {Math.round(maxIncomeInChart * 0.50)}
              </text>
              <text x="35" y="144" textAnchor="end" fontSize="9" fill="#94a3b8" fontFamily="monospace">
                {Math.round(maxIncomeInChart * 0.25)}
              </text>
              <text x="35" y="174" textAnchor="end" fontSize="9" fill="#94a3b8" fontFamily="monospace">
                0
              </text>

              {/* Draw Bars for each day */}
              {pastDaysChartData.map((data, index) => {
                const totalDays = pastDaysChartData.length;
                const spacing = 400 / totalDays;
                const startX = 60 + index * spacing;
                const barWidth = 32;
                
                // Height calculation
                const proportion = data.income / maxIncomeInChart;
                const barHeight = proportion * 150; // max height is 150px
                const startY = 170 - barHeight;

                return (
                  <g key={data.date} className="group cursor-pointer">
                    {/* Background hover guide path */}
                    <rect 
                      x={startX - 10} 
                      y="15" 
                      width={barWidth + 20} 
                      height="155" 
                      fill="transparent" 
                      className="hover:fill-slate-50/50 transition-colors"
                    />

                    {/* Actual Bar with a premium gradient-like slate emerald accent */}
                    <rect
                      x={startX}
                      y={startY}
                      width={barWidth}
                      height={barHeight}
                      rx="4"
                      fill={index === totalDays - 1 ? '#059669' : '#34d399'}
                      className="transition-all duration-300 hover:fill-emerald-800"
                    />

                    {/* Text above bar */}
                    <text
                      x={startX + barWidth / 2}
                      y={startY - 6}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="bold"
                      fill="#334155"
                      fontFamily="monospace"
                    >
                      {data.income > 0 ? `฿${data.income}` : ''}
                    </text>

                    {/* X axis labels */}
                    <text
                      x={startX + barWidth / 2}
                      y="185"
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight={index === totalDays - 1 ? 'semibold' : 'normal'}
                      fill={index === totalDays - 1 ? '#0f172a' : '#64748b'}
                    >
                      {data.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="mt-1 flex items-center justify-center gap-6 text-2xs text-slate-500 border-t border-slate-50 pt-4">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded bg-emerald-400" /> ย้อนหลัง 6 วัน
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded bg-emerald-600" /> รายได้สะสมวันปัจจุบัน
            </span>
          </div>
        </div>

        {/* Right Side: Contract & Market stats check */}
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-xs flex flex-col justify-between" id="stalls-occupancy-list">
          <div>
            <h3 className="text-lg font-medium text-slate-800">แบ่งลักษณะสัญญาเช่า</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">ปริมาณแผงที่เปิดจัดสัญญาค้าขาย</p>

            <div className="space-y-4">
              {/* Daily segment */}
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700">
                  <span>สัญญาเช่ารายวัน</span>
                  <span className="font-mono text-emerald-700">
                    {stalls.filter(s => s.rentType === 'daily' && s.status === 'occupied').length} แผง
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100">
                  <div 
                    className="h-2 rounded-full bg-emerald-500 transition-all" 
                    style={{ 
                      width: `${(stalls.filter(s => s.rentType === 'daily' && s.status === 'occupied').length / totalStallsCount) * 100}%` 
                    }} 
                  />
                </div>
                <div className="mt-1 text-right text-3xs font-mono text-slate-400">
                  คาดการณ์รวม: ฿{estimations.daily}/วัน
                </div>
              </div>

              {/* Monthly segment */}
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700">
                  <span>สัญญาเช่ารายเดือน</span>
                  <span className="font-mono text-indigo-700">
                    {stalls.filter(s => s.rentType === 'monthly' && s.status === 'occupied').length} แผง
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100">
                  <div 
                    className="h-2 rounded-full bg-indigo-500 transition-all" 
                    style={{ 
                      width: `${(stalls.filter(s => s.rentType === 'monthly' && s.status === 'occupied').length / totalStallsCount) * 100}%` 
                    }} 
                  />
                </div>
                <div className="mt-1 text-right text-3xs font-mono text-slate-400">
                  สัญญารวม: ฿{estimations.monthly}/เดือน
                </div>
              </div>

              {/* Yearly segment */}
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700">
                  <span>สัญญาเช่ารายปี</span>
                  <span className="font-mono text-violet-700">
                    {stalls.filter(s => s.rentType === 'yearly' && s.status === 'occupied').length} แผง
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100">
                  <div 
                    className="h-2 rounded-full bg-violet-500 transition-all" 
                    style={{ 
                      width: `${(stalls.filter(s => s.rentType === 'yearly' && s.status === 'occupied').length / totalStallsCount) * 100}%` 
                    }} 
                  />
                </div>
                <div className="mt-1 text-right text-3xs font-mono text-slate-400">
                  สัญญารวม: ฿{estimations.yearly}/ปี
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-50 pt-5 space-y-2.5">
            <h4 className="text-2xs font-semibold uppercase tracking-wider text-slate-400">เข้าถึงเมนูด่วนเพื่อคุมตลาด</h4>
            <div className="grid grid-cols-2 gap-2">
              <button 
                id="btn-quick-checkin"
                onClick={() => onTabChange('attendance')}
                className="flex flex-col items-center justify-center rounded-xl border border-slate-100 bg-slate-50/50 p-2.5 text-center text-xs text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/50 transition cursor-pointer"
              >
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 mb-1" />
                <span>ลงเวลารายวัน</span>
              </button>
              <button
                id="btn-quick-stalls"
                onClick={() => onTabChange('stalls')}
                className="flex flex-col items-center justify-center rounded-xl border border-slate-100 bg-slate-50/50 p-2.5 text-center text-xs text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/50 transition cursor-pointer"
              >
                <Home className="h-4.5 w-4.5 text-indigo-600 mb-1" />
                <span>แผนผังแผงค้า</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Real-time checklist today issues */}
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-xs" id="dashboard-unpaid-checklist">
        <div className="flex items-center gap-2 mb-4">
          <AlertCircle className="h-5 w-5 text-amber-500" />
          <h3 className="text-lg font-medium text-slate-800">
            แผงค้างจ่าย / รอจ่ายเงิน ประจำวันนี้ ({formatThaiDate(selectedDate, true)})
          </h3>
        </div>

        {todaysAttendance.filter(a => a.paymentStatus !== 'paid').length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-400">
            🎉 ยอดเยี่ยม! วันนี้แผงค้าที่มาตลาดชำระเงินครบหมดเรียบร้อยแล้ว
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400">
                  <th className="pb-3 select-none">แผงค้า</th>
                  <th className="pb-3 select-none">ชื่อแม่ค้า</th>
                  <th className="pb-3 select-none">โซนความสะดวก</th>
                  <th className="pb-3 select-none text-right">ค่าเช่าของวัน</th>
                  <th className="pb-3 select-none text-center">ประเภทเช่า</th>
                  <th className="pb-3 select-none">สถานะตรวจสอบ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm">
                {todaysAttendance.filter(a => a.paymentStatus !== 'paid').map(att => {
                  const stall = stalls.find(s => s.id === att.stallId);
                  const merchant = merchants.find(m => m.id === att.merchantId);
                  if (!stall) return null;

                  let dailyPrice = stall.rentPrice;
                  if (stall.rentType === 'monthly') dailyPrice = Math.round(stall.rentPrice / 30);
                  if (stall.rentType === 'yearly') dailyPrice = Math.round(stall.rentPrice / 365);

                  return (
                    <tr key={att.id} className="hover:bg-slate-50/40">
                      <td className="py-3 font-mono font-medium text-slate-900">{stall.number}</td>
                      <td className="py-3 font-medium text-slate-700">{merchant?.name || 'ไม่มีชื่อแม่ค้า'}</td>
                      <td className="py-3 text-xs text-slate-500">{stall.zone}</td>
                      <td className="py-3 text-right font-mono text-slate-800">{formatBaht(dailyPrice)}</td>
                      <td className="py-3 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-3xs font-medium justify-center ${
                          stall.rentType === 'daily' ? 'bg-amber-50 text-amber-700 font-medium' : 'bg-indigo-50 text-indigo-700 font-medium'
                        }`}>
                          {translateRentType(stall.rentType)}
                        </span>
                      </td>
                      <td className="py-3">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          att.paymentStatus === 'unpaid' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${att.paymentStatus === 'unpaid' ? 'bg-rose-600 animate-pulse' : 'bg-amber-500'}`} />
                          {att.paymentStatus === 'unpaid' ? 'ค้างจ่าย' : 'รอจ่าย / อยู่ระหว่างการทวง'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
