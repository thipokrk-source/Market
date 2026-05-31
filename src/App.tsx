/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Stall, Merchant, Attendance, LineConfig } from './types';
import { 
  INITIAL_STALLS, 
  INITIAL_MERCHANTS, 
  INITIAL_ATTENDANCE, 
  INITIAL_LINE_CONFIG 
} from './mockData';
import { 
  formatBaht, 
  formatThaiDate, 
  exportToCSV, 
  translateRentType 
} from './utils';
import {
  GOOGLE_APPS_SCRIPT_CODE,
  fetchGoogleSheetsDatabase,
  pushGoogleSheetsDatabase,
  downloadStallsTemplate,
  downloadMerchantsTemplate,
  parseCSV
} from './googleSync';
import Dashboard from './components/Dashboard';
import { 
  LayoutDashboard, 
  Store, 
  Users, 
  CalendarCheck, 
  BellRing, 
  Download, 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  X, 
  Check, 
  AlertCircle, 
  AlertTriangle,
  CheckCircle2, 
  Info,
  ChevronRight,
  UserPlus,
  TrendingUp,
  RefreshCw,
  Copy,
  UploadCloud,
  FileSpreadsheet,
  Settings,
  HelpCircle,
  FileDown,
  Lock
} from 'lucide-react';

export default function App() {
  // --- 1. Persistent Reactive States ---
  const [stalls, setStalls] = useState<Stall[]>([]);
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [lineConfig, setLineConfig] = useState<LineConfig>(INITIAL_LINE_CONFIG);

  // Google Sheets Integration states
  const [googleScriptUrl, setGoogleScriptUrl] = useState<string>(() => {
    return localStorage.getItem('market_google_script_url') || '';
  });
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isAutoSync, setIsAutoSync] = useState<boolean>(() => {
    return localStorage.getItem('market_auto_sync') !== 'false';
  });
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(() => {
    return localStorage.getItem('market_last_synced_at') || '';
  });
  const [lastSyncError, setLastSyncError] = useState<string | null>(() => {
    return localStorage.getItem('market_last_sync_error') || null;
  });

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  
  // Date selection state
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  // User notifications inside the web page (Alert Banner states)
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // --- 2. LocalStorage Sync Core ---
  useEffect(() => {
    try {
      // Force auto-clear of initial demo data in browser once as requested by the user
      const hasClearedDemoV3 = localStorage.getItem('market_has_cleared_demo_v3') === 'true';
      if (!hasClearedDemoV3) {
        localStorage.setItem('market_stalls', JSON.stringify([]));
        localStorage.setItem('market_merchants', JSON.stringify([]));
        localStorage.setItem('market_attendance', JSON.stringify([]));
        localStorage.setItem('market_has_cleared_demo_v3', 'true');
      }

      const storedStalls = localStorage.getItem('market_stalls');
      const storedMerchants = localStorage.getItem('market_merchants');
      const storedAttendance = localStorage.getItem('market_attendance');
      const storedLineConfig = localStorage.getItem('market_line_config');

      if (storedStalls) setStalls(JSON.parse(storedStalls));
      else {
        setStalls([]);
        localStorage.setItem('market_stalls', JSON.stringify([]));
      }

      if (storedMerchants) setMerchants(JSON.parse(storedMerchants));
      else {
        setMerchants([]);
        localStorage.setItem('market_merchants', JSON.stringify([]));
      }

      if (storedAttendance) setAttendance(JSON.parse(storedAttendance));
      else {
        setAttendance([]);
        localStorage.setItem('market_attendance', JSON.stringify([]));
      }

      if (storedLineConfig) {
        const parsed = JSON.parse(storedLineConfig);
        if (!parsed.marketName || parsed.marketName === 'ตลาดยิ่งเจริญพัฒนา' || parsed.marketName === 'Market Rent Tracker') {
          parsed.marketName = 'ตลาดนัดรวมใจ';
          localStorage.setItem('market_line_config', JSON.stringify(parsed));
        }
        setLineConfig(parsed);
      } else {
        const dLine = { ...INITIAL_LINE_CONFIG };
        setLineConfig(dLine);
        localStorage.setItem('market_line_config', JSON.stringify(dLine));
      }
    } catch (err) {
      console.error('Error loading data from localStorage:', err);
      // Fallbacks
      setStalls([]);
      setMerchants([]);
      setAttendance([]);
    }
  }, []);

  // Live Auto-Pull from Google Sheets on application startup
  useEffect(() => {
    const scriptUrl = localStorage.getItem('market_google_script_url') || '';
    if (!scriptUrl) return;

    const autoPullOnStart = async () => {
      setIsSyncing(true);
      setLastSyncError(null);
      localStorage.removeItem('market_last_sync_error');
      try {
        console.log('[Google Sync] Auto-pulling fresh data on startup...');
        const data = await fetchGoogleSheetsDatabase(scriptUrl);
        if (data.stalls) {
          setStalls(data.stalls);
          localStorage.setItem('market_stalls', JSON.stringify(data.stalls));
        }
        if (data.merchants) {
          setMerchants(data.merchants);
          localStorage.setItem('market_merchants', JSON.stringify(data.merchants));
        }
        if (data.attendance) {
          setAttendance(data.attendance);
          localStorage.setItem('market_attendance', JSON.stringify(data.attendance));
        }
        if (data.lineConfig) {
          setLineConfig(data.lineConfig);
          localStorage.setItem('market_line_config', JSON.stringify(data.lineConfig));
        }
        const now = new Date().toLocaleString('th-TH', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
        setLastSyncedAt(now);
        localStorage.setItem('market_last_synced_at', now);
        console.log('[Google Sync] Startup auto-pull completed successfully.');
      } catch (err: any) {
        console.error('[Google Sync] Startup auto-pull error:', err);
        const errMsg = err.message || String(err);
        setLastSyncError(errMsg);
        localStorage.setItem('market_last_sync_error', errMsg);
      } finally {
        setIsSyncing(false);
      }
    };

    autoPullOnStart();
  }, []);

  // Auto-sync triggering helper (runs in background to not block UI)
  const triggerAutoSync = async (
    currentStalls: Stall[],
    currentMerchants: Merchant[],
    currentAttendance: Attendance[],
    currentLineConfig: LineConfig
  ) => {
    const isAuto = localStorage.getItem('market_auto_sync') !== 'false';
    const scriptUrl = localStorage.getItem('market_google_script_url') || '';
    if (!scriptUrl || !isAuto) return;

    try {
      await pushGoogleSheetsDatabase(scriptUrl, {
        stalls: currentStalls,
        merchants: currentMerchants,
        attendance: currentAttendance,
        lineConfig: currentLineConfig
      });
      const now = new Date().toLocaleString('th-TH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      setLastSyncedAt(now);
      localStorage.setItem('market_last_synced_at', now);
      setLastSyncError(null);
      localStorage.removeItem('market_last_sync_error');
      console.log('[Google Sync] Auto-synced with Google Sheets successfully.');
    } catch (err: any) {
      console.error('[Google Auto Sync Error]', err);
      const errMsg = err.message || String(err);
      setLastSyncError(errMsg);
      localStorage.setItem('market_last_sync_error', errMsg);
    }
  };

  // Sync helpers with Auto-Sync integration
  const updateStallsAndMerchantsAndSync = (newStalls: Stall[], newMerchants: Merchant[]) => {
    setStalls(newStalls);
    setMerchants(newMerchants);
    localStorage.setItem('market_stalls', JSON.stringify(newStalls));
    localStorage.setItem('market_merchants', JSON.stringify(newMerchants));
    triggerAutoSync(newStalls, newMerchants, attendance, lineConfig);
  };

  const updateStallsAndSync = (newStalls: Stall[]) => {
    setStalls(newStalls);
    localStorage.setItem('market_stalls', JSON.stringify(newStalls));
    triggerAutoSync(newStalls, merchants, attendance, lineConfig);
  };

  const updateMerchantsAndSync = (newMerchants: Merchant[]) => {
    setMerchants(newMerchants);
    localStorage.setItem('market_merchants', JSON.stringify(newMerchants));
    triggerAutoSync(stalls, newMerchants, attendance, lineConfig);
  };

  const updateAttendanceAndSync = (newAttendance: Attendance[]) => {
    setAttendance(newAttendance);
    localStorage.setItem('market_attendance', JSON.stringify(newAttendance));
    triggerAutoSync(stalls, merchants, newAttendance, lineConfig);
  };

  const updateLineConfigAndSync = (newConfig: LineConfig) => {
    setLineConfig(newConfig);
    localStorage.setItem('market_line_config', JSON.stringify(newConfig));
    triggerAutoSync(stalls, merchants, attendance, newConfig);
  };

  // Toast feedback trigger helper
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  // --- 3. Lazy Initialize / Auto-generate attendance checklist when date is selected ---
  // If no attendance exists for the selected date, automatically create template items
  // representing all active (occupied) stalls so the owner can register them in one click!
  useEffect(() => {
    if (stalls.length === 0 || selectedDate === '') return;

    const existingLogs = attendance.filter(a => a.date === selectedDate);
    const occupiedStalls = stalls.filter(s => s.status === 'occupied' && s.merchantId);

    // If there is no attendance entry recorded for this date, let's pre-populate
    if (existingLogs.length === 0 && occupiedStalls.length > 0) {
      const templateAttendance: Attendance[] = occupiedStalls.map((stall, index) => {
        // pro-rated default payment amount
        let proRatedAmount = stall.rentPrice;
        if (stall.rentType === 'monthly') {
          proRatedAmount = Math.round(stall.rentPrice / 30);
        } else if (stall.rentType === 'yearly') {
          proRatedAmount = Math.round(stall.rentPrice / 365);
        }

        return {
          id: `att-gen-${selectedDate}-${stall.id}-${index}`,
          date: selectedDate,
          stallId: stall.id,
          merchantId: stall.merchantId || '',
          isPresent: true, // Default to present
          paymentStatus: 'paid', // Default to paid upon checkin
          amountPaid: proRatedAmount
        };
      });

      const updatedAttendance = [...templateAttendance, ...attendance];
      updateAttendanceAndSync(updatedAttendance);
      showToast(`เปิดบันทึกข้อมูลการมาและรับเงินค่าเช่าสำหรับวันที่ ${formatThaiDate(selectedDate)} แล้ว`, 'info');
    }
  }, [selectedDate, stalls, attendance]);


  // --- 4. Modals and Forms states ---
  // Stalls Modals & Temp States
  const [isStallModalOpen, setIsStallModalOpen] = useState(false);
  const [editingStall, setEditingStall] = useState<Stall | null>(null);
  const [stallForm, setStallForm] = useState({
    number: '',
    zone: 'อาหารปรุงสำเร็จ',
    sizeSqm: 10,
    rentPrice: 120,
    rentType: 'daily' as 'daily' | 'monthly' | 'yearly'
  });
  const [stallQuery, setStallQuery] = useState('');

  // Merchants Modals & Temp States
  const [isMerchantModalOpen, setIsMerchantModalOpen] = useState(false);
  const [editingMerchant, setEditingMerchant] = useState<Merchant | null>(null);
  const [merchantForm, setMerchantForm] = useState({
    name: '',
    phone: '',
    stallId: '',
    startDate: new Date().toISOString().split('T')[0],
    depositAmount: 0,
    lineId: '',
    isCasual: false
  });
  const [merchantQuery, setMerchantQuery] = useState('');

  // Casual Merchant Walk-In Allocation modal state
  const [isCasualAllocModalOpen, setIsCasualAllocModalOpen] = useState(false);
  const [casualAllocForm, setCasualAllocForm] = useState({
    stallId: '',
    merchantMode: 'new' as 'new' | 'existing',
    merchantId: '',
    newName: '',
    newPhone: '',
    newLineId: '',
    amountPaid: 0,
    paymentStatus: 'paid' as 'paid' | 'pending' | 'unpaid'
  });

  // Custom Confirmation Dialog State
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  // Filtered Lists using search queries
  const filteredStallsList = useMemo(() => {
    return stalls.filter(s => 
      s.number.toLowerCase().includes(stallQuery.toLowerCase()) ||
      s.zone.toLowerCase().includes(stallQuery.toLowerCase()) ||
      s.rentType.toLowerCase().includes(stallQuery.toLowerCase())
    );
  }, [stalls, stallQuery]);

  const filteredMerchantsList = useMemo(() => {
    return merchants.filter(m => {
      const associatedStall = stalls.find(s => s.id === m.stallId);
      return (
        m.name.toLowerCase().includes(merchantQuery.toLowerCase()) ||
        m.phone.toLowerCase().includes(merchantQuery.toLowerCase()) ||
        (associatedStall && associatedStall.number.toLowerCase().includes(merchantQuery.toLowerCase()))
      );
    });
  }, [merchants, merchantQuery, stalls]);

  // --- 5. Stall Management operations ---
  const handleOpenStallModal = (stall?: Stall) => {
    if (stall) {
      setEditingStall(stall);
      setStallForm({
        number: stall.number,
        zone: stall.zone,
        sizeSqm: stall.sizeSqm,
        rentPrice: stall.rentPrice,
        rentType: stall.rentType
      });
    } else {
      setEditingStall(null);
      setStallForm({
        number: '',
        zone: 'อาหารปรุงสำเร็จ',
        sizeSqm: 10,
        rentPrice: 120,
        rentType: 'daily'
      });
    }
    setIsStallModalOpen(true);
  };

  const handleSaveStall = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stallForm.number.trim()) {
      showToast('กรุณาระบุเลขที่แผงค้า (เช่น A05)', 'error');
      return;
    }

    if (editingStall) {
      // Edit
      const updated = stalls.map(s => {
        if (s.id === editingStall.id) {
          return {
            ...s,
            number: stallForm.number.toUpperCase(),
            zone: stallForm.zone,
            sizeSqm: Number(stallForm.sizeSqm),
            rentPrice: Number(stallForm.rentPrice),
            rentType: stallForm.rentType
          };
        }
        return s;
      });
      updateStallsAndSync(updated);
      showToast(`แก้ไขข้อมูลแผงค้า ${stallForm.number} สำเร็จ`, 'success');
    } else {
      // Check duplicate stall number
      if (stalls.some(s => s.number.toUpperCase() === stallForm.number.toUpperCase())) {
        showToast(`เลขแผงค้า ${stallForm.number} มีอยู่ในระบบแล้ว`, 'error');
        return;
      }

      // Add New
      const newStall: Stall = {
        id: `st-custom-${Date.now()}`,
        number: stallForm.number.toUpperCase(),
        zone: stallForm.zone,
        sizeSqm: Number(stallForm.sizeSqm),
        rentPrice: Number(stallForm.rentPrice),
        rentType: stallForm.rentType,
        status: 'vacant'
      };
      updateStallsAndSync([...stalls, newStall]);
      showToast(`เพิ่มแผงค้าใหม่ ${stallForm.number} เรียบร้อย`, 'success');
    }

    setIsStallModalOpen(false);
    setEditingStall(null);
  };

  const handleDeleteStall = (id: string, number: string) => {
    const stall = stalls.find(s => s.id === id);
    if (stall && stall.status === 'occupied') {
      const associatedMerchant = merchants.find(m => m.stallId === id);
      const merchantName = associatedMerchant ? associatedMerchant.name : 'ไม่ระบุชื่อ';
      
      setConfirmDialog({
        isOpen: true,
        title: '🚨 ยืนยันการบังคับลบแผงและสัญญาแม่ค้า',
        message: `แผงค้า ${number} นี้มีผู้เช่าปัจจุบันคือ "${merchantName}" หากดำเนินการลบแผงค้าแผงนี้ ระบบจะทำลบรายชื่อและยกเลิกสัญญาของแม่ค้า "${merchantName}" โดยอัตโนมัติ!\n\nคุณยืนยันการลบแผงและสัญญาแม่ค้าเช่านี้พร้อมกันจริงหรือไม่?`,
        confirmText: 'ลบแผงและยกเลิกสัญญา',
        cancelText: 'ยกเลิก',
        isDanger: true,
        onConfirm: () => {
          const updatedMerchants = merchants.filter(m => m.stallId !== id);
          const updatedStalls = stalls.filter(s => s.id !== id);
          updateStallsAndMerchantsAndSync(updatedStalls, updatedMerchants);
          showToast(`ลบแผงค้า ${number} และยกเลิกสัญญาแม่ค้าเรียบร้อยแล้ว`, 'success');
          setConfirmDialog(null);
        }
      });
      return;
    }

    setConfirmDialog({
      isOpen: true,
      title: 'ลบแผงค้า',
      message: `คุณมั่นใจหรือไม่ที่จะลบแผงค้า ${number} ออกจากระบบ?`,
      confirmText: 'ลบแผงค้า',
      cancelText: 'ยกเลิก',
      isDanger: true,
      onConfirm: () => {
        const filtered = stalls.filter(s => s.id !== id);
        updateStallsAndSync(filtered);
        showToast(`ลบแผงค้า ${number} สำเร็จ`, 'success');
        setConfirmDialog(null);
      }
    });
  };


  // --- 6. Merchant Management operations ---
  const handleOpenMerchantModal = (merchant?: Merchant) => {
    if (merchant) {
      setEditingMerchant(merchant);
      setMerchantForm({
        name: merchant.name,
        phone: merchant.phone,
        stallId: merchant.stallId,
        startDate: merchant.startDate,
        depositAmount: merchant.depositAmount,
        lineId: merchant.lineId || '',
        isCasual: !!merchant.isCasual
      });
    } else {
      setEditingMerchant(null);
      // Auto-select first vacant stall if any
      const vacantStalls = stalls.filter(s => s.status === 'vacant');
      setMerchantForm({
        name: '',
        phone: '',
        stallId: vacantStalls.length > 0 ? vacantStalls[0].id : '',
        startDate: new Date().toISOString().split('T')[0],
        depositAmount: 0,
        lineId: '',
        isCasual: false
      });
    }
    setIsMerchantModalOpen(true);
  };

  const handleSaveMerchant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!merchantForm.name.trim()) {
      showToast('กรุณาระบุชื่อแม่ค้า / ผู้เช่าแผง', 'error');
      return;
    }
    if (!merchantForm.isCasual && !merchantForm.stallId) {
      showToast('กรุณาเลือกแผงค้าที่จะทำการปล่อยเช่าสัญญาระยะยาว', 'error');
      return;
    }

    if (editingMerchant) {
      // Handle lease change to positive space
      const oldStallId = editingMerchant.stallId;
      const newStallId = merchantForm.isCasual ? '' : merchantForm.stallId;

      const updatedMerchants = merchants.map(m => {
        if (m.id === editingMerchant.id) {
          return {
            ...m,
            name: merchantForm.name,
            phone: merchantForm.phone,
            stallId: newStallId,
            startDate: merchantForm.startDate,
            depositAmount: Number(merchantForm.depositAmount),
            lineId: merchantForm.lineId,
            isCasual: merchantForm.isCasual
          };
        }
        return m;
      });

      // Update stalling status map
      let updatedStalls = [...stalls];
      if (oldStallId !== newStallId) {
        // Free old
        updatedStalls = updatedStalls.map(s => {
          if (oldStallId && s.id === oldStallId) {
            return { ...s, status: 'vacant' as const, merchantId: undefined };
          }
          if (newStallId && s.id === newStallId) {
            return { ...s, status: 'occupied' as const, merchantId: editingMerchant.id };
          }
          return s;
        });
      }

      updateStallsAndMerchantsAndSync(updatedStalls, updatedMerchants);
      showToast(`อัปเดตข้อมูลและสัญญาของ ${merchantForm.name} เรียบร้อย`, 'success');
    } else {
      // Create new Merchant
      const newMercId = `m-${Date.now()}`;
      const newMerchant: Merchant = {
        id: newMercId,
        name: merchantForm.name,
        phone: merchantForm.phone,
        stallId: merchantForm.isCasual ? '' : merchantForm.stallId,
        startDate: merchantForm.startDate,
        depositAmount: Number(merchantForm.depositAmount),
        lineId: merchantForm.lineId,
        isCasual: merchantForm.isCasual
      };

      // Set Assigned Stall status to occupied
      let updatedStalls = [...stalls];
      if (!merchantForm.isCasual && merchantForm.stallId) {
        updatedStalls = stalls.map(s => {
          if (s.id === merchantForm.stallId) {
            return {
              ...s,
              status: 'occupied' as const,
              merchantId: newMercId
            };
          }
          return s;
        });
      }

      updateStallsAndMerchantsAndSync(updatedStalls, [...merchants, newMerchant]);
      showToast(`บันทึกสัญญาเช่าและเพิ่มแม่ค้า ${merchantForm.name} สำเร็จ`, 'success');
    }

    setIsMerchantModalOpen(false);
    setEditingMerchant(null);
  };

  const handleDeleteMerchant = (id: string, name: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'ยกเลิกสัญญาเช่าและลบแม่ค้า',
      message: `คุณต้องการยกเลิกสัญญาเช่าและลบประวัติของแม่ค้า "${name}" ออกจากระบบ? (แผงค้าที่เขาเช่าอยู่จะเปลี่ยนสถานะเป็นว่าง)`,
      confirmText: 'ยกเลิกสัญญาและลบ',
      cancelText: 'ยกเลิก',
      isDanger: true,
      onConfirm: () => {
        const targetMerchant = merchants.find(m => m.id === id);
        
        // Mark stall vacant
        let updatedStalls = [...stalls];
        if (targetMerchant) {
          updatedStalls = stalls.map(s => {
            if (s.id === targetMerchant.stallId) {
              return { ...s, status: 'vacant' as const, merchantId: undefined };
            }
            return s;
          });
        }

        // Remove merchant
        const filteredMerchants = merchants.filter(m => m.id !== id);
        updateStallsAndMerchantsAndSync(updatedStalls, filteredMerchants);

        showToast(`ยกเลิกสัญญาเช่าแผงและคืนสิทธิ์ห้องแผงให้กับตลาดเรียบร้อย`, 'success');
        setConfirmDialog(null);
      }
    });
  };

  // --- 6.5 Casual Merchant (Walk-In) Allocation Helpers ---
  const vacantStallsToday = useMemo(() => {
    const presentStallIds = new Set(
      attendance.filter(a => a.date === selectedDate && a.isPresent).map(a => a.stallId)
    );
    return stalls.filter(s => !presentStallIds.has(s.id));
  }, [stalls, attendance, selectedDate]);

  const handleOpenCasualAllocModal = () => {
    const available = vacantStallsToday;
    if (available.length === 0) {
      showToast('ไม่มีแผงค้าว่างในระบบสำหรับการจัดสรรให้แม่ค้าขาจรในวันนี้', 'error');
      return;
    }
    const firstStall = available[0];
    let defaultPrice = firstStall.rentPrice;
    if (firstStall.rentType === 'monthly') defaultPrice = Math.round(firstStall.rentPrice / 30);
    else if (firstStall.rentType === 'yearly') defaultPrice = Math.round(firstStall.rentPrice / 365);

    setCasualAllocForm({
      stallId: firstStall.id,
      merchantMode: 'new',
      merchantId: '',
      newName: '',
      newPhone: '',
      newLineId: '',
      amountPaid: defaultPrice,
      paymentStatus: 'paid'
    });
    setIsCasualAllocModalOpen(true);
  };

  const handleSaveCasualAlloc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!casualAllocForm.stallId) {
      showToast('กรุณาเลือกแผงค้าว่างสำหรับการจัดสรร', 'error');
      return;
    }

    let targetMerchantId = '';
    let updatedMerchants = [...merchants];

    if (casualAllocForm.merchantMode === 'new') {
      const name = casualAllocForm.newName.trim();
      if (!name) {
        showToast('กรุณาระบุชื่อแม่ค้าขาจร', 'error');
        return;
      }
      targetMerchantId = `m-casual-${Date.now()}`;
      const newCasualMerchant: Merchant = {
        id: targetMerchantId,
        name,
        phone: casualAllocForm.newPhone.trim() || '-',
        lineId: casualAllocForm.newLineId.trim(),
        stallId: '', // Walk-in has no main/permanent lease contract
        startDate: selectedDate,
        depositAmount: 0,
        isCasual: true
      };
      updatedMerchants.push(newCasualMerchant);
    } else {
      if (!casualAllocForm.merchantId) {
        showToast('กรุณาเลือกแม่ค้าขาจรที่มีอยู่ในระบบ', 'error');
        return;
      }
      targetMerchantId = casualAllocForm.merchantId;
    }

    // Now append attendance check-in for tonight!
    const newAttId = `att-casual-${Date.now()}`;
    const newAttEntry: Attendance = {
      id: newAttId,
      date: selectedDate,
      stallId: casualAllocForm.stallId,
      merchantId: targetMerchantId,
      isPresent: true,
      paymentStatus: casualAllocForm.paymentStatus,
      amountPaid: Number(casualAllocForm.amountPaid)
    };

    // Keep it in sync
    updateStallsAndMerchantsAndSync(stalls, updatedMerchants);
    updateAttendanceAndSync([newAttEntry, ...attendance]);

    setIsCasualAllocModalOpen(false);
    showToast(`จัดสรรและบันทึกข้อมูลค่าเช่ารายวันให้แม่ค้าขาจรเรียบร้อยแล้ว`, 'success');
  };


  // --- 7. Attendance Registry operations ---
  const currentDaysAttendance = useMemo(() => {
    return attendance.filter(a => a.date === selectedDate);
  }, [attendance, selectedDate]);

  const toggleAttendancePresence = (attId: string, currentVal: boolean) => {
    const updated = attendance.map(a => {
      if (a.id === attId) {
        const isPresent = !currentVal;
        // Find associated stall price to set default amountPaid based on status
        const isNowPresent = isPresent;
        let amount = 0;
        if (isNowPresent) {
          const stall = stalls.find(s => s.id === a.stallId);
          if (stall) {
            amount = stall.rentPrice;
            if (stall.rentType === 'monthly') amount = Math.round(stall.rentPrice / 30);
            else if (stall.rentType === 'yearly') amount = Math.round(stall.rentPrice / 365);
          }
        }
        return {
          ...a,
          isPresent,
          paymentStatus: isNowPresent ? ('paid' as const) : ('unpaid' as const),
          amountPaid: amount
        };
      }
      return a;
    });
    updateAttendanceAndSync(updated);
  };

  const handleUpdatePaymentStatus = (attId: string, status: 'paid' | 'unpaid' | 'pending') => {
    const updated = attendance.map(a => {
      if (a.id === attId) {
        let amount = 0;
        if (status === 'paid') {
          const stall = stalls.find(s => s.id === a.stallId);
          if (stall) {
            amount = stall.rentPrice;
            if (stall.rentType === 'monthly') amount = Math.round(stall.rentPrice / 30);
            else if (stall.rentType === 'yearly') amount = Math.round(stall.rentPrice / 365);
          }
        }
        return {
          ...a,
          paymentStatus: status,
          amountPaid: amount
        };
      }
      return a;
    });
    updateAttendanceAndSync(updated);
  };

  const handleUpdateAmountPaid = (attId: string, value: number) => {
    const updated = attendance.map(a => {
      if (a.id === attId) {
        return {
          ...a,
          amountPaid: isNaN(value) ? 0 : value
        };
      }
      return a;
    });
    updateAttendanceAndSync(updated);
  };

  const handleQuickCheckinAll = (isPresent: boolean) => {
    const dayAttendanceIds = currentDaysAttendance.map(a => a.id);
    const updated = attendance.map(a => {
      if (dayAttendanceIds.includes(a.id)) {
        let amount = 0;
        if (isPresent) {
          const stall = stalls.find(s => s.id === a.stallId);
          if (stall) {
            amount = stall.rentPrice;
            if (stall.rentType === 'monthly') amount = Math.round(stall.rentPrice / 30);
            else if (stall.rentType === 'yearly') amount = Math.round(stall.rentPrice / 365);
          }
        }
        return {
          ...a,
          isPresent,
          paymentStatus: isPresent ? ('paid' as const) : ('unpaid' as const),
          amountPaid: amount
        };
      }
      return a;
    });
    updateAttendanceAndSync(updated);
    showToast(isPresent ? 'ลงชื่อว่ามาขายของครบถ้วน' : 'เคลียร์สถานะเป็นหยุดเช่าทั้งหมดในวันนี้', 'info');
  };

  const handleQuickPaidAll = () => {
    const dayAttendanceIds = currentDaysAttendance.map(a => a.id);
    const updated = attendance.map(a => {
      if (dayAttendanceIds.includes(a.id) && a.isPresent) {
        const stall = stalls.find(s => s.id === a.stallId);
        let amount = 0;
        if (stall) {
          amount = stall.rentPrice;
          if (stall.rentType === 'monthly') amount = Math.round(stall.rentPrice / 30);
          else if (stall.rentType === 'yearly') amount = Math.round(stall.rentPrice / 365);
        }
        return {
          ...a,
          paymentStatus: 'paid' as const,
          amountPaid: amount
        };
      }
      return a;
    });
    updateAttendanceAndSync(updated);
    showToast('ปรับสถานะแผงที่มาทั้งหมดเป็น ชำระเรียบร้อย', 'success');
  };





  // --- 8.5 Google Sheets Synchronization Engine & Importers ---
  const handlePullFromGoogleSheets = async () => {
    if (!googleScriptUrl) {
      showToast('กรุณาระบุ Web App URL ของ Google Apps Script ในช่องตั้งค่า', 'error');
      setActiveTab('settings');
      return;
    }
    setIsSyncing(true);
    setLastSyncError(null);
    localStorage.removeItem('market_last_sync_error');
    try {
      const data = await fetchGoogleSheetsDatabase(googleScriptUrl);
      if (data.stalls) {
        setStalls(data.stalls);
        localStorage.setItem('market_stalls', JSON.stringify(data.stalls));
      }
      if (data.merchants) {
        setMerchants(data.merchants);
        localStorage.setItem('market_merchants', JSON.stringify(data.merchants));
      }
      if (data.attendance) {
        setAttendance(data.attendance);
        localStorage.setItem('market_attendance', JSON.stringify(data.attendance));
      }
      if (data.lineConfig) {
        setLineConfig(data.lineConfig);
        localStorage.setItem('market_line_config', JSON.stringify(data.lineConfig));
      }
      const now = new Date().toLocaleString('th-TH');
      setLastSyncedAt(now);
      localStorage.setItem('market_last_synced_at', now);
      showToast(`ดึงฐานข้อมูลเรียบร้อย! โหลดแผงค้า ${data.stalls?.length || 0} รายการ และแม่ค้า ${data.merchants?.length || 0} รายการสำเร็จ`, 'success');
    } catch (err: any) {
      const errMsg = err.message || String(err);
      setLastSyncError(errMsg);
      localStorage.setItem('market_last_sync_error', errMsg);
      showToast(`ซิงค์ข้อมูลล้มเหลว: ${err.message || 'โปรดตรวจเช็คลิงก์สคริปต์ของท่าน'}`, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePushToGoogleSheets = async () => {
    if (!googleScriptUrl) {
      showToast('กรุณาระบุ Web App URL ของ Google Apps Script ในช่องตั้งค่า', 'error');
      setActiveTab('settings');
      return;
    }
    setConfirmDialog({
      isOpen: true,
      title: 'อัปเดตข้อมูลขึ้น Google Sheets',
      message: 'คุณมั่นใจที่จะนำข้อมูลในระบบเครื่องของท่านขึ้นไปเขียนทับข้อมูลใน Google Sheets เพื่อทำเป็นดาต้าเบสหลักหรือไม่?',
      confirmText: 'ใช่, ต้องการเขียนทับ',
      cancelText: 'ยกเลิก',
      isDanger: false,
      onConfirm: async () => {
        setConfirmDialog(null);
        setIsSyncing(true);
        setLastSyncError(null);
        localStorage.removeItem('market_last_sync_error');
        try {
          await pushGoogleSheetsDatabase(googleScriptUrl, {
            stalls,
            merchants,
            attendance,
            lineConfig
          });
          const now = new Date().toLocaleString('th-TH');
          setLastSyncedAt(now);
          localStorage.setItem('market_last_synced_at', now);
          showToast('บันทึกความคืบหน้าปัจจุบันขึ้นโฮสต์ Google Sheets สำเร็จเรียบร้อย!', 'success');
        } catch (err: any) {
          const errMsg = err.message || String(err);
          setLastSyncError(errMsg);
          localStorage.setItem('market_last_sync_error', errMsg);
          showToast(`ส่งข้อมูลล้มเหลว: ${err.message}`, 'error');
        } finally {
          setIsSyncing(false);
        }
      }
    });
  };

  const handleDownloadTemplateFile = (type: 'stalls' | 'merchants') => {
    if (type === 'stalls') {
      const { headers, rows } = downloadStallsTemplate();
      const headersTH = ['number (เลขที่แผงค้า)', 'zone (โซนตลาด)', 'sizeSqm (ขนาด ตรม.)', 'rentPrice (ราคาต่อรอบ)', 'rentType (daily / monthly / yearly)'];
      exportToCSV('market_stalls_template', headersTH, rows);
      showToast('ดาวน์โหลดไฟล์เทมเพลตทะเบียนแผงค้าเรียบร้อยแล้ว!', 'success');
    } else {
      const { headers, rows } = downloadMerchantsTemplate();
      const headersTH = ['name (ชื่อแม่ค้า)', 'phone (เบอร์ติดต่อ)', 'stallNumber (เลขแผงที่ลงสัญญา)', 'startDate (วันที่เริม YYYY-MM-DD)', 'depositAmount (เงินสะสมมัดจำ)'];
      exportToCSV('market_merchants_template', headersTH, rows);
      showToast('ดาวน์โหลดไฟล์เทมเพลตสำหรับขึ้นทะเบียนสัญญาแม่ค้าเรียบร้อยแล้ว!', 'success');
    }
  };

  const handleImportCSVDataFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) return;

        const { headers, rows } = parseCSV(text);
        if (headers.length === 0) {
          showToast('หัวข้อไฟล์ CSV ว่างเปล่า หรือไฟล์ไม่ถูกต้อง', 'error');
          return;
        }

        const cleanHeader = (h: string) => h.split('(')[0].trim().toLowerCase();
        const cleanedHeaders = headers.map(cleanHeader);

        if (cleanedHeaders.includes('number') || cleanedHeaders.includes('zone') || cleanedHeaders.includes('sizesqm')) {
          // Import Stalls
          const numberIdx = cleanedHeaders.indexOf('number');
          const zoneIdx = cleanedHeaders.indexOf('zone');
          const sizeIdx = cleanedHeaders.includes('sizesqm') ? cleanedHeaders.indexOf('sizesqm') : -1;
          const priceIdx = cleanedHeaders.includes('rentprice') ? cleanedHeaders.indexOf('rentprice') : -1;
          const typeIdx = cleanedHeaders.includes('renttype') ? cleanedHeaders.indexOf('renttype') : -1;

          let updatedStalls = [...stalls];
          let importedCount = 0;
          let updatedCount = 0;

          rows.forEach(row => {
            if (row.length === 0 || !row[numberIdx]) return;
            const num = row[numberIdx].trim().toUpperCase();
            const zone = row[zoneIdx] ? row[zoneIdx].trim() : 'ทั่วไป';
            const size = sizeIdx !== -1 && row[sizeIdx] ? Number(row[sizeIdx]) : 10;
            const price = priceIdx !== -1 && row[priceIdx] ? Number(row[priceIdx]) : 100;
            const rawType = typeIdx !== -1 && row[typeIdx] ? row[typeIdx].trim().toLowerCase() : 'daily';
            const rentType: 'daily' | 'monthly' | 'yearly' = 
              (rawType === 'monthly' || rawType === 'yearly' || rawType === 'daily') ? rawType : 'daily';

            const existingIndex = updatedStalls.findIndex(s => s.number === num);
            if (existingIndex !== -1) {
              updatedStalls[existingIndex] = {
                ...updatedStalls[existingIndex],
                zone,
                sizeSqm: isNaN(size) ? 10 : size,
                rentPrice: isNaN(price) ? 100 : price,
                rentType
              };
              updatedCount++;
            } else {
              updatedStalls.push({
                id: `st-import-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
                number: num,
                zone,
                sizeSqm: isNaN(size) ? 10 : size,
                rentPrice: isNaN(price) ? 100 : price,
                rentType,
                status: 'vacant'
              });
              importedCount++;
            }
          });

          updateStallsAndSync(updatedStalls);
          showToast(`นำเข้าเสร็จสมบูรณ์: เพิ่มแผงใหม่ ${importedCount} แผง, อัปเดตข้อมูลเดิม ${updatedCount} แผงในระบบ`, 'success');
        } else if (cleanedHeaders.includes('name') || cleanedHeaders.includes('stallnumber')) {
          // Import Merchants
          const nameIdx = cleanedHeaders.indexOf('name');
          const phoneIdx = cleanedHeaders.includes('phone') ? cleanedHeaders.indexOf('phone') : -1;
          const stallNumIdx = cleanedHeaders.indexOf('stallnumber');
          const startIdx = cleanedHeaders.includes('startdate') ? cleanedHeaders.indexOf('startdate') : -1;
          const depositIdx = cleanedHeaders.includes('depositamount') ? cleanedHeaders.indexOf('depositamount') : -1;

          let updatedMerchants = [...merchants];
          let updatedStalls = [...stalls];
          let importedCount = 0;
          let warningCount = 0;

          rows.forEach(row => {
            if (row.length === 0 || !row[nameIdx]) return;
            const name = row[nameIdx].trim();
            const phone = phoneIdx !== -1 && row[phoneIdx] ? row[phoneIdx].trim() : '-';
            const stallNum = row[stallNumIdx] ? row[stallNumIdx].trim().toUpperCase() : '';
            const startDate = startIdx !== -1 && row[startIdx] ? row[startIdx].trim() : new Date().toISOString().split('T')[0];
            const deposit = depositIdx !== -1 && row[depositIdx] ? Number(row[depositIdx]) : 0;

            const associatedStallIndex = updatedStalls.findIndex(s => s.number === stallNum);
            const merchantId = `m-import-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

            if (associatedStallIndex !== -1) {
              const targetStall = updatedStalls[associatedStallIndex];
              
              // Only link if the stall does not have someone renting it already
              if (targetStall.status === 'vacant') {
                updatedMerchants.push({
                  id: merchantId,
                  name,
                  phone,
                  stallId: targetStall.id,
                  startDate,
                  depositAmount: isNaN(deposit) ? 0 : deposit
                });

                updatedStalls[associatedStallIndex] = {
                  ...targetStall,
                  status: 'occupied',
                  merchantId
                };
                importedCount++;
              } else {
                // If occupied, add as unassigned merchant
                updatedMerchants.push({
                  id: merchantId,
                  name,
                  phone,
                  stallId: '',
                  startDate,
                  depositAmount: isNaN(deposit) ? 0 : deposit
                });
                warningCount++;
              }
            } else {
              warningCount++;
              updatedMerchants.push({
                id: merchantId,
                name,
                phone,
                stallId: '',
                startDate,
                depositAmount: isNaN(deposit) ? 0 : deposit
              });
            }
          });

          updateStallsAndMerchantsAndSync(updatedStalls, updatedMerchants);
          
          if (warningCount > 0) {
            showToast(`เปิดทะเบียนสัญญาแม่ค้าแล้ว บางรายการจับคู่แผงสัญญาย้อนหลังไม่ได้ (${warningCount} แผง)`, 'info');
          } else {
            showToast(`นำเข้าประวัติสัญญาแม่ค้าสำเร็จทั้งหมด ${importedCount} แผง!`, 'success');
          }
        }
      } catch (err) {
        showToast('เกิดข้อผิดพลาดในการโหลดไฟล์ CSV', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleExportTodayPayments = () => {
    try {
      const headers = ['วันที่', 'เลขแผงค้า', 'ชื่อแม่ค้า', 'เบอร์โทร', 'ราคาค่าเช่า', 'รูปแบบการชำระ', 'สถานะวันนี้', 'จ่ายเงินจริง (บาท)'];
      const rows = currentDaysAttendance.map(a => {
        const stall = stalls.find(s => s.id === a.stallId);
        const merchant = merchants.find(m => m.id === a.merchantId);
        return [
          a.date,
          stall ? stall.number : 'ไม่พบบัญชี',
          merchant ? merchant.name : 'ไม่พบคู่สัญญา',
          merchant ? merchant.phone : '-',
          stall ? stall.rentPrice : 0,
          stall ? translateRentType(stall.rentType) : '-',
          a.isPresent ? 'มา' : 'หยุด',
          a.amountPaid
        ];
      });
      exportToCSV(`attendance_report_${selectedDate}`, headers, rows);
      showToast('ดาวน์โหลดไฟล์จัดเก็บเงินสดวันนี้สำเร็จ!', 'success');
    } catch (err) {
      showToast('เกิดข้อผิดพลาดในการดาวน์โหลดไฟล์', 'error');
    }
  };

  const handleExportStalls = () => {
    try {
      const headers = ['ไอดีแผง', 'เลขแผง', 'โซน', 'ขนาด (ตรม.)', 'ราคาค่าเช่า', 'ค่าเช่าแบบ', 'สถานะสัญญา'];
      const rows = stalls.map(s => [
        s.id,
        s.number,
        s.zone,
        s.sizeSqm,
        s.rentPrice,
        translateRentType(s.rentType),
        s.status === 'occupied' ? 'มีผู้เช่า' : 'ว่าง'
      ]);
      exportToCSV('market_stalls_report', headers, rows);
      showToast('ดาวน์โหลดทะเบียนแผงค้าแง่งานสำเร็จ!', 'success');
    } catch (err) {
      showToast('เกิดข้อผิดพลาดในการดาวน์โหลดไฟล์', 'error');
    }
  };

  const handleExportMerchants = () => {
    try {
      const headers = ['ไอดีแม่ค้า', 'ชื่อแม่ค้า', 'เบอร์โทร', 'ไอดีแผงสัญญา', 'เลขแผงสัญญา', 'วันที่เริ่มเช่า', 'เงินมัดจำจริงกลางตาราง'];
      const rows = merchants.map(m => {
        const stall = stalls.find(s => s.id === m.stallId);
        return [
          m.id,
          m.name,
          m.phone,
          m.stallId,
          stall ? stall.number : 'ไม่มี',
          m.startDate,
          m.depositAmount
        ];
      });
      exportToCSV('market_merchants_report', headers, rows);
      showToast('ดาวน์โหลดประมวลสัญญาแม่ค้าสำเร็จ!', 'success');
    } catch (err) {
      showToast('เกิดข้อผิดพลาดในการดาวน์โหลดไฟล์', 'error');
    }
  };

  const handleClearAllData = () => {
    setConfirmDialog({
      isOpen: true,
      title: '🛑 ยืนยันการล้างข้อมูลทั้งหมด',
      message: 'คำเตือน: คุณมั่นใจที่จะต้องการล้างข้อมูลแผงค้า แม่ค้าเช่า และประวัติรายงานทั้งหมดให้เป็นค่าว่างเพื่อเริ่มต้นทำรายการใหม่จริงหรือไม่? ข้อมูลทั้งหมดที่บันทึกในเครื่องจะหายไปทันที',
      confirmText: 'ใช่, ล้างข้อมูลทั้งหมด',
      cancelText: 'ยกเลิก',
      isDanger: true,
      onConfirm: () => {
        setStalls([]);
        setMerchants([]);
        setAttendance([]);
        localStorage.setItem('market_stalls', JSON.stringify([]));
        localStorage.setItem('market_merchants', JSON.stringify([]));
        localStorage.setItem('market_attendance', JSON.stringify([]));

        // Also trigger auto sync to clear Sheets if auto sync is enabled
        triggerAutoSync([], [], [], lineConfig);
        showToast('ล้างข้อมูลภายในระบบเริ่มต้นเรียบร้อยแล้ว!', 'success');
        setConfirmDialog(null);
      }
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-850 antialiased font-sans flex flex-col pb-20 md:pb-0">
      {/* 1. TOAST Notification system */}
      {toast && (
        <div 
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 rounded-xl px-5 py-4 shadow-xl border animate-bounce ${
            toast.type === 'success' 
              ? 'bg-emerald-600 border-emerald-500 text-white' 
              : toast.type === 'error' 
                ? 'bg-rose-600 border-rose-500 text-white' 
                : 'bg-indigo-600 border-indigo-500 text-white'
          }`}
          id="global-toast-banner"
        >
          {toast.type === 'success' && <CheckCircle2 className="h-5 w-5" />}
          {toast.type === 'error' && <AlertCircle className="h-5 w-5" />}
          {toast.type === 'info' && <Info className="h-5 w-5" />}
          <span className="text-sm font-medium">{toast.message}</span>
          <button onClick={() => setToast(null)} className="ml-1 text-white/75 hover:text-white cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 2. Sleek Visual Header (Consistent on desktop/mobile) */}
      <header className="sticky top-0 z-45 w-full border-b border-slate-100 bg-white/90 backdrop-blur-md px-4 py-3 md:px-6 md:py-4.5 shadow-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 md:h-11 md:w-11 items-center justify-center rounded-xl bg-emerald-600 shadow-sm text-white">
              <Store className="h-5 w-5 md:h-6 md:w-6" />
            </div>
            <div>
              <h1 className="text-base md:text-xl font-bold tracking-tight text-slate-900 leading-tight">
                {lineConfig.marketName || 'ตลาดนัดรวมใจ'}
              </h1>
              <p className="text-4xs md:text-3xs text-slate-400 font-semibold tracking-wide uppercase">
                ระบบจัดการแผง
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Real-time date selector */}
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 md:px-3">
              <input 
                type="date" 
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-xs md:text-sm font-bold text-slate-700 outline-none cursor-pointer"
                id="market-tracker-date-selector"
              />
            </div>
          </div>
        </div>
      </header>

      {/* 3. Main Workspace container */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 md:py-8 md:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          
          {/* A. DESKTOP SIDEBAR NAVIGATION (Hidden on mobile) */}
          <div className="hidden md:block lg:col-span-1 space-y-3">
            <div className="rounded-2xl border border-slate-100 bg-white p-3 shadow-xs">
              <p className="text-3xs font-semibold uppercase tracking-wider text-slate-400 px-3 py-2">เมนูการควบคุม</p>
              
              <nav className="space-y-1">
                <button
                  id="tab-dashboard"
                  onClick={() => setActiveTab('dashboard')}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition cursor-pointer ${
                    activeTab === 'dashboard' 
                      ? 'bg-emerald-50 text-emerald-800 font-bold' 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                  }`}
                >
                  <LayoutDashboard className="h-4.5 w-4.5" />
                  <span>แดชบอร์ดสรุปผล</span>
                </button>

                <button
                  id="tab-stalls"
                  onClick={() => setActiveTab('stalls')}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition cursor-pointer ${
                    activeTab === 'stalls' 
                      ? 'bg-emerald-50 text-emerald-800 font-bold' 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                  }`}
                >
                  <Store className="h-4.5 w-4.5" />
                  <span>จัดการแผงค้า</span>
                  <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-3xs font-semibold text-slate-600">
                    {stalls.length}
                  </span>
                </button>

                <button
                  id="tab-merchants"
                  onClick={() => setActiveTab('merchants')}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition cursor-pointer ${
                    activeTab === 'merchants' 
                      ? 'bg-emerald-50 text-emerald-800 font-bold' 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                  }`}
                >
                  <Users className="h-4.5 w-4.5" />
                  <span>ข้อมูลแม่ค้าแผงเช่า</span>
                  <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-3xs font-semibold text-slate-600">
                    {merchants.length}
                  </span>
                </button>

                <button
                  id="tab-attendance"
                  onClick={() => setActiveTab('attendance')}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition cursor-pointer ${
                    activeTab === 'attendance' 
                      ? 'bg-emerald-50 text-emerald-800 font-bold' 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                  }`}
                >
                  <CalendarCheck className="h-4.5 w-4.5" />
                  <span>บันทึกมาตลาด</span>
                  <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-3xs font-semibold text-slate-600">
                    {currentDaysAttendance.length}
                  </span>
                </button>

                <button
                  id="tab-settings"
                  onClick={() => setActiveTab('settings')}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition cursor-pointer ${
                    activeTab === 'settings' 
                      ? 'bg-emerald-50 text-emerald-800 font-bold' 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                  }`}
                >
                  <Settings className="h-4.5 w-4.5" />
                  <span>ตั้งค่าและเชื่อมต่อ</span>
                  {googleScriptUrl ? (
                    <span className="ml-auto inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  ) : (
                    <span className="ml-auto inline-block h-2 w-2 rounded-full bg-amber-400" />
                  )}
                </button>
              </nav>
            </div>

            {/* Quick Summary Sidebar Panel */}
            <div className="rounded-2xl border border-slate-100 bg-white p-4.5 shadow-xs">
              <span className="flex items-center gap-1 text-3xs font-bold uppercase tracking-wider text-slate-400">
                <TrendingUp className="h-3 w-3 text-emerald-600" /> สรุปย่อตลาดวันนี้
              </span>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between border-b border-slate-50 pb-1.5">
                  <span className="text-slate-500">จำนวนแผงทั้งหมด</span>
                  <span className="font-mono font-semibold text-slate-800">{stalls.length} แผง</span>
                </div>
                <div className="flex justify-between border-b border-slate-50 pb-1.5">
                  <span className="text-slate-500">ว่างอยู่</span>
                  <span className="font-semibold text-emerald-600">
                    {stalls.filter(s => s.status === 'vacant' && !attendance.some(a => a.date === selectedDate && a.stallId === s.id && a.isPresent)).length} แผง
                  </span>
                </div>
                <div className="flex justify-between pb-0.5">
                  <span className="text-slate-500">เช่าค้าขายแล้ว</span>
                  <span className="font-semibold text-slate-800">
                    {stalls.filter(s => s.status === 'occupied' || attendance.some(a => a.date === selectedDate && a.stallId === s.id && a.isPresent)).length} แผง
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Core Content Area */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-100 p-4 md:p-8 shadow-xs">
            
            {/* A. DASHBOARD VIEW */}
            {activeTab === 'dashboard' && (
              <Dashboard 
                stalls={stalls} 
                merchants={merchants} 
                attendance={attendance} 
                onTabChange={(tab) => setActiveTab(tab)}
                selectedDate={selectedDate}
              />
            )}

            {/* B. STALLS MANAGEMENT VIEW */}
            {activeTab === 'stalls' && (
              <div id="stalls-module">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
                  <div>
                    <h2 className="text-xl md:text-2xl font-semibold tracking-tight text-slate-800">แผงค้าและขนาดตารางเมตร</h2>
                    <p className="mt-1 text-xs md:text-sm text-slate-500">เพิ่ม ลบ หรือแก้ไขข้อมูลแผงตลาด ราคาค่าเช่า ลักษณะสัญญา และเช็คสถานะปล่อยเช่า</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                    <button
                      id="btn-export-stalls"
                      onClick={handleExportStalls}
                      className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs md:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                    >
                      <Download className="h-4 w-4 text-slate-500" />
                      <span>Export ข้อมูล</span>
                    </button>
                    <button
                      id="btn-add-new-stall"
                      onClick={() => handleOpenStallModal()}
                      className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs md:text-sm font-semibold text-white hover:bg-slate-800 transition cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>เพิ่มแผงค้าใหม่</span>
                    </button>
                  </div>
                </div>

                {/* Filter and Search Bar */}
                <div className="flex flex-col md:flex-row items-center gap-3.5 mb-6">
                  <div className="relative w-full max-w-md">
                    <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="ค้นหาเลขแผงค้า, โซน, สัญญาเช่า..."
                      value={stallQuery}
                      onChange={(e) => setStallQuery(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-xs md:text-sm text-slate-700 placeholder-slate-400 outline-none focus:border-emerald-500 focus:bg-white"
                      id="stalls-search-input"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-3xs md:text-xs text-slate-500 ml-auto self-start md:self-center">
                    แสดงแผงค้าทั้งหมด <span className="font-mono font-semibold text-slate-800">{filteredStallsList.length}</span> รายการ
                  </div>
                </div>

                {/* Stalls grid list */}
                {filteredStallsList.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 border border-dashed border-slate-200 rounded-xl">
                    <Store className="h-9 w-9 text-slate-300 mx-auto mb-2" />
                    ไม่มีแผงค้าที่ตรงตามรอบค้นหาในขณะนี้
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredStallsList.map(stall => {
                      const merc = merchants.find(m => m.stallId === stall.id);
                      const todayAtt = attendance.find(a => a.date === selectedDate && a.stallId === stall.id && a.isPresent);
                      const isOccupiedToday = stall.status === 'occupied' || !!todayAtt;

                      let activeMerc = merc;
                      if (todayAtt) {
                        const attMerc = merchants.find(m => m.id === todayAtt.merchantId);
                        if (attMerc) {
                          activeMerc = attMerc;
                        }
                      }

                      return (
                        <div 
                          key={stall.id} 
                          className={`rounded-2xl border p-4.5 md:p-5 transition-all flex flex-col justify-between ${
                            isOccupiedToday 
                              ? 'border-slate-100 bg-slate-50/40 hover:bg-slate-50' 
                              : 'border-emerald-100 bg-emerald-50/25 hover:bg-emerald-50/40'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between">
                              <div>
                                <span className="font-mono text-lg md:text-xl font-bold tracking-tight text-slate-800">{stall.number}</span>
                                <span className="ml-1.5 inline-block rounded-md bg-slate-100 px-1.5 py-0.5 text-4xs font-semibold text-slate-500">
                                  {stall.zone}
                                </span>
                              </div>
                              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-4xs font-bold ${
                                isOccupiedToday 
                                  ? 'bg-indigo-50 text-indigo-700' 
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}>
                                {isOccupiedToday 
                                  ? (todayAtt && activeMerc?.isCasual ? 'เช่าแล้ว (ขาจร)' : 'เช่าแล้ว') 
                                  : 'แผงว่าง'}
                              </span>
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-3 text-2xs md:text-xs border-b border-slate-100 pb-3">
                              <div>
                                <span className="text-slate-400 text-4xs uppercase font-semibold">ขนาดแผง</span>
                                <p className="font-bold text-slate-700">{stall.sizeSqm} ตร.ม.</p>
                              </div>
                              <div>
                                <span className="text-slate-400 text-4xs uppercase font-semibold">ค่าเช่า ({translateRentType(stall.rentType)})</span>
                                <p className="font-mono font-bold text-slate-800">{formatBaht(stall.rentPrice)}</p>
                              </div>
                            </div>

                            <div className="mt-2.5 text-2xs md:text-xs">
                              <span className="text-slate-400 text-4xs uppercase font-semibold">
                                {todayAtt && activeMerc?.isCasual ? 'คนเช่าขาจรวันนี้' : 'ผู้ลงสัญญาหลัก'}
                              </span>
                              {activeMerc ? (
                                <div className="mt-1">
                                  <p className="font-bold text-slate-800 leading-tight">
                                    {activeMerc.name}
                                    {activeMerc.isCasual && (
                                      <span className="ml-1.5 inline-flex items-center rounded-full bg-indigo-100 px-1.5 py-0.2 text-[9px] font-bold text-indigo-850">
                                        ขาจร
                                      </span>
                                    )}
                                  </p>
                                  <p className="text-slate-400 text-4xs font-mono mt-0.5">{activeMerc.phone}</p>
                                </div>
                              ) : (
                                <p className="mt-1 text-slate-400 italic">ว่าง (ยังไม่มีสัญญานายแผง)</p>
                              )}
                            </div>
                          </div>

                          <div className="mt-4 flex items-center justify-end gap-1 border-t border-slate-100/60 pt-2.5">
                            <button
                              onClick={() => handleOpenStallModal(stall)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                              title="แก้ไขข้อมูลแผง"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteStall(stall.id, stall.number)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              title="ลบแผงค้า"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* C. MERCHANTS MANAGEMENT VIEW */}
            {activeTab === 'merchants' && (
              <div id="merchants-module">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
                  <div>
                    <h2 className="text-xl md:text-2xl font-semibold tracking-tight text-slate-800">ลงทะเบียนข้อมูลประวัติแม่ค้า / จดสัญญา</h2>
                    <p className="mt-1 text-xs md:text-sm text-slate-500">จดสัญญาคู่แผง มัดจำ และเก็บประวัติผู้เช่าหลักในตลาด</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                    <button
                      id="btn-export-merchants"
                      onClick={handleExportMerchants}
                      className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs md:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                    >
                      <Download className="h-4 w-4 text-slate-500" />
                      <span>Export ข้อมูล</span>
                    </button>
                    <button
                      id="btn-add-new-merchant"
                      onClick={() => handleOpenMerchantModal()}
                      className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs md:text-sm font-semibold text-white hover:bg-slate-800 transition cursor-pointer"
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>ปล่อยเช่าแผง / จดคนเช่าใหม่</span>
                    </button>
                  </div>
                </div>

                {/* Filter and Search Bar */}
                <div className="flex flex-col md:flex-row items-center gap-3.5 mb-6">
                  <div className="relative w-full max-w-md">
                    <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="ค้นหาชื่อแม่ค้า, เบอร์โทรศัพท์, เลขแผงค้า..."
                      value={merchantQuery}
                      onChange={(e) => setMerchantQuery(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-xs md:text-sm text-slate-700 placeholder-slate-400 outline-none focus:border-emerald-500 focus:bg-white"
                      id="merchants-search-input"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-3xs md:text-xs text-slate-500 ml-auto self-start md:self-center">
                    แม่ค้าเช่าสัญญาในระบบ <span className="font-mono font-semibold text-slate-800">{filteredMerchantsList.length}</span> ราย
                  </div>
                </div>

                {/* Merchants Table List */}
                {filteredMerchantsList.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 border border-dashed border-slate-200 rounded-xl">
                    <Users className="h-9 w-9 text-slate-300 mx-auto mb-2" />
                    ไม่พบทะเบียนแม่ค้าเช่าจากการค้นหาปัจจุบัน
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-100 rounded-2xl">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/60 text-3xs font-semibold text-slate-500 uppercase tracking-wider">
                          <th className="py-3 px-4">ชื่อผู้ส่งสัญญา - แม่ค้า</th>
                          <th className="py-3 px-4">เบอร์ติดต่อ</th>
                          <th className="py-3 px-4 text-center">แผงที่ลงจอง</th>
                          <th className="py-3 px-4">วันทำจองกสัญนา</th>
                          <th className="py-3 px-4 text-right">มัดจำสำรอง (฿)</th>
                          <th className="py-3 px-4 text-right">แก้ไข</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 text-xs md:text-sm">
                        {filteredMerchantsList.map(m => {
                          const associatedStall = stalls.find(s => s.id === m.stallId);
                          return (
                            <tr key={m.id} className="hover:bg-slate-50/35">
                              <td className="py-3 px-4">
                                <div className="flex flex-col">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-slate-900">{m.name}</span>
                                    {m.isCasual ? (
                                      <span className="inline-flex items-center rounded-full bg-indigo-100 px-2 py-0.5 text-3xs font-bold text-indigo-800">
                                        ขาจร (Walk-In)
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-3xs font-bold text-emerald-850">
                                        ประจำ
                                      </span>
                                    )}
                                  </div>
                                  {m.lineId && (
                                    <span className="text-4xs text-emerald-600 font-bold mt-0.5 flex items-center gap-1">
                                      <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                      LINE: {m.lineId}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-4 text-slate-600 font-mono text-xs">{m.phone}</td>
                              <td className="py-3 px-4 text-center">
                                {m.isCasual ? (
                                  <span className="inline-block rounded-lg bg-slate-100 font-mono font-semibold text-slate-500 px-2 py-0.5 text-3xs">
                                    ไม่มีแผงประจำ
                                  </span>
                                ) : associatedStall ? (
                                  <span className="inline-block rounded-lg bg-indigo-50 font-mono font-bold text-indigo-700 px-2.5 py-0.5 text-xs">
                                    {associatedStall.number}
                                  </span>
                                ) : (
                                  <span className="text-rose-500 italic text-3xs">แผงถูกลบ/ไร้สิทธิ์เช่า</span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-slate-500">{formatThaiDate(m.startDate)}</td>
                              <td className="py-3 px-4 text-right font-mono text-slate-700 font-bold">
                                {formatBaht(m.depositAmount)}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    onClick={() => handleOpenMerchantModal(m)}
                                    className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
                                    title="แก้ไขข้อมูลสัญญา"
                                  >
                                    <Edit3 className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteMerchant(m.id, m.name)}
                                    className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 cursor-pointer"
                                    title="ยกเลิกสัญญาเช่าแผง"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* D. DAILY ATTENDANCE & PAYMENT CHECKS VIEW */}
            {activeTab === 'attendance' && (
              <div id="attendance-registry">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
                  <div>
                    <h2 className="text-xl md:text-2xl font-semibold tracking-tight text-slate-800">
                      เช็คชื่อแม่ค้ามาตลาดประจำวัน & รับเงินค่าแผง
                    </h2>
                    <p className="mt-1 text-xs md:text-sm text-slate-500">
                      บันทึกความเรียบร้อยรายวัน ทวงค้างจ่าย เช็คยอดมาขาย ประจำวันที่ <strong>{formatThaiDate(selectedDate, false)}</strong>
                    </p>
                  </div>
                  
                  {/* Action Group */}
                  <div className="flex flex-wrap items-center gap-1.5 self-start md:self-center">
                    <button
                      id="btn-export-attendance"
                      onClick={handleExportTodayPayments}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5 text-slate-550" />
                      <span>Export ข้อมูล</span>
                    </button>
                    <button
                      onClick={() => handleQuickCheckinAll(true)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      มาทุกแผง
                    </button>
                    <button
                      onClick={() => handleQuickPaidAll()}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                    >
                      เก็บสมบูรณ์ทุกแผง
                    </button>
                    <button
                      onClick={handleOpenCasualAllocModal}
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100 cursor-pointer flex items-center gap-1"
                    >
                      <UserPlus className="h-3.5 w-3.5 text-indigo-650" />
                      <span>จัดสรรแผงแม่ค้าขาจร (Walk-In)</span>
                    </button>
                  </div>
                </div>

                {/* Day status summary block */}
                <div className="mb-6 rounded-2xl bg-slate-50 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-4 text-xs md:text-sm">
                    <div>
                      <span className="text-4xs font-bold uppercase tracking-wider text-slate-400">เปิดแผงจดจอง</span>
                      <p className="font-bold text-slate-800">{currentDaysAttendance.length} แผงเช่า</p>
                    </div>
                    <div className="border-l border-slate-200 pl-3">
                      <span className="text-4xs font-bold uppercase tracking-wider text-slate-400">มาขายจริง</span>
                      <p className="font-bold text-emerald-600">
                        {currentDaysAttendance.filter(a => a.isPresent).length} แผง
                      </p>
                    </div>
                    <div className="border-l border-slate-200 pl-3">
                      <span className="text-4xs font-bold uppercase tracking-wider text-slate-400">หยุดวันนี้</span>
                      <p className="font-bold text-rose-500">
                        {currentDaysAttendance.filter(a => !a.isPresent).length} แผง
                      </p>
                    </div>
                    <div className="border-l border-slate-200 pl-3">
                      <span className="text-4xs font-bold uppercase tracking-wider text-slate-400">ยอดเก็บรับวันนี้</span>
                      <p className="font-mono font-bold text-indigo-700">
                        {formatBaht(currentDaysAttendance.filter(a => a.paymentStatus === 'paid').reduce((sum, a) => sum + a.amountPaid, 0))}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Registry Table List */}
                {currentDaysAttendance.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 border border-dashed border-slate-200 rounded-xl">
                    <p className="text-sm font-semibold text-slate-600">ไม่มีแผงทำสัญญาค้าเช่าในตลาดขณะนี้</p>
                    <p className="text-2xs text-slate-400 mt-1">กรุณาทำสัญญาจับจองในแท็บ "ข้อมูลแม่ค้าแผงเช่า" ก่อนเริ่มลงชื่อทำงาน</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-100 rounded-2xl">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/60 text-3xs font-semibold text-slate-500 uppercase">
                          <th className="py-3 px-4 text-center">แผงค้า</th>
                          <th className="py-3 px-4">ชื่อแม่ค้า</th>
                          <th className="py-3 px-4 text-center">เช็คชื่อ</th>
                          <th className="py-3 px-4">การเงินประจำวัน</th>
                          <th className="py-3 px-4 text-right">จำนวนชำระ (฿)</th>
                          <th className="py-3 px-4">ค่ารอบ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 text-xs md:text-sm">
                        {currentDaysAttendance.map(att => {
                          const stall = stalls.find(s => s.id === att.stallId);
                          const merchant = merchants.find(m => m.id === att.merchantId);
                          if (!stall) return null;

                          return (
                            <tr key={att.id} className={`hover:bg-slate-50/20 ${!att.isPresent ? 'bg-slate-50/40 text-slate-400' : ''}`}>
                              <td className="py-3 px-4 text-center font-mono font-bold text-slate-900">{stall.number}</td>
                              <td className="py-3 px-4 font-semibold">
                                <div className="flex flex-col">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <p className={att.isPresent ? 'text-slate-800 font-bold' : 'text-slate-400 line-through'}>
                                      {merchant?.name || 'ไม่มีชื่อจอง'}
                                    </p>
                                    {merchant?.isCasual && (
                                      <span className="inline-flex items-center rounded-full bg-indigo-100 px-1.5 py-0.2 text-[9px] font-bold text-indigo-805">
                                        ขาจร
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-4xs text-slate-400 font-mono mt-0.5 flex flex-wrap items-center gap-1.5">
                                    <span>{stall.zone}</span>
                                    {merchant?.lineId && (
                                      <span className="text-emerald-600 font-bold">• Line: {merchant.lineId}</span>
                                    )}
                                  </p>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-center">
                                <button
                                  onClick={() => toggleAttendancePresence(att.id, att.isPresent)}
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-3xs font-bold cursor-pointer transition ${
                                    att.isPresent 
                                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' 
                                      : 'bg-rose-50 text-rose-700 border border-rose-100'
                                  }`}
                                >
                                  {att.isPresent ? (
                                    <>
                                      <Check className="h-3 w-3" />
                                      <span>มาขาย</span>
                                    </>
                                  ) : (
                                    <>
                                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                                      <span>หยุดแผง</span>
                                    </>
                                  )}
                                </button>
                              </td>
                              <td className="py-3 px-4">
                                <select
                                  value={att.paymentStatus}
                                  disabled={!att.isPresent}
                                  onChange={(e) => handleUpdatePaymentStatus(att.id, e.target.value as any)}
                                  className={`rounded-lg border px-2 py-0.5 text-3xs md:text-xs font-bold focus:outline-none focus:border-emerald-500 bg-white ${
                                    att.paymentStatus === 'paid' 
                                      ? 'border-emerald-100 text-emerald-800 bg-emerald-50/20' 
                                      : att.paymentStatus === 'pending' 
                                        ? 'border-amber-100 text-amber-800 bg-amber-50/20' 
                                        : 'border-rose-100 text-rose-800 bg-rose-50/20'
                                  }`}
                                >
                                  <option value="paid">จ่ายครบ</option>
                                  <option value="pending">รอโอน</option>
                                  <option value="unpaid">ค้างจ่าย</option>
                                </select>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <input
                                  type="number"
                                  disabled={!att.isPresent}
                                  value={att.amountPaid}
                                  onChange={(e) => handleUpdateAmountPaid(att.id, parseInt(e.target.value))}
                                  className="w-16 md:w-20 rounded-md border border-slate-200 px-1.5 py-0.5 text-right font-mono font-bold text-xs text-slate-700 outline-none focus:border-emerald-500 bg-white"
                                />
                              </td>
                              <td className="py-3 px-4 text-4xs font-mono text-slate-400">
                                {formatBaht(stall.rentPrice)} ({translateRentType(stall.rentType)})
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* E. CONSOLIDATED SETTINGS & SYNC CENTER */}
            {activeTab === 'settings' && (
              <div id="settings-sync-panel" className="space-y-8 animate-fade-in">
                {/* Section Header */}
                <div className="border-b border-slate-100 pb-5">
                  <h2 className="text-xl md:text-2xl font-bold tracking-tight text-slate-800 flex items-center gap-2">
                    <Settings className="h-5 w-5 md:h-6 md:w-6 text-emerald-600" />
                    <span>ตั้งค่าระบบ (System Settings)</span>
                  </h2>
                  <p className="mt-1 text-xs md:text-sm text-slate-500 leading-tight">
                    ตั้งค่าและปรับแต่งข้อมูลทั่วไปของตลาดค้าเช่า
                  </p>
                </div>

                {/* Card 0: Market Profile & Information Settings */}
                <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4" id="market-profile-settings">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-3xs font-bold text-emerald-800 uppercase">
                      <Store className="h-3.5 w-3.5" />
                      <span>ข้อมูลทั่วไปของตลาด</span>
                    </span>
                    <h3 className="text-sm md:text-base font-bold text-slate-800">แก้ไขชื่อตลาด (Edit Market Name)</h3>
                    <p className="text-3xs md:text-xs text-slate-500 leading-relaxed">
                      ชื่อตลาดจะแสดงเป็นพาดหัวหลักของระบบ แดชบอร์ดวิเคราะห์ และหัวไฟล์รายงานที่คุณส่งออกหรือแชร์
                    </p>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto md:min-w-[340px]">
                    <input
                      type="text"
                      placeholder="ระบุชื่อตลาดของคุณที่นี่..."
                      value={lineConfig.marketName}
                      onChange={(e) => {
                        const updated = { ...lineConfig, marketName: e.target.value };
                        updateLineConfigAndSync(updated);
                      }}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs md:text-sm text-slate-800 font-bold placeholder-slate-400 outline-none focus:border-emerald-500 bg-slate-50/50"
                    />
                  </div>
                </div>

              </div>
            )}

          </div>
        </div>
      </main>

      {/* 4. HIGHLY TOUCH-OPTIMIZED BOTTOM NAVIGATION BAR (Visible strictly on mobile screen sizes) */}
      <nav className="md:hidden fixed bottom-1 left-3 right-3 z-45 bg-white/95 backdrop-blur-md border border-slate-100 rounded-2xl h-[64px] flex justify-around items-center shadow-2xl px-2">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center justify-center w-12 h-12 rounded-xl transition ${
            activeTab === 'dashboard' ? 'text-emerald-700 bg-emerald-50 scale-105 font-bold' : 'text-slate-400 hover:text-slate-700'
          }`}
          title="แดชบอร์ด"
        >
          <LayoutDashboard className="h-5 w-5" />
          <span className="text-4xs mt-1 font-semibold">สรุปแผง</span>
        </button>

        <button
          onClick={() => setActiveTab('stalls')}
          className={`flex flex-col items-center justify-center w-12 h-12 rounded-xl transition ${
            activeTab === 'stalls' ? 'text-emerald-700 bg-emerald-50 scale-105 font-bold' : 'text-slate-400 hover:text-slate-700'
          }`}
          title="แผงค้า"
        >
          <Store className="h-5 w-5" />
          <span className="text-4xs mt-1 font-semibold">แผงตลาด</span>
        </button>

        <button
          onClick={() => setActiveTab('merchants')}
          className={`flex flex-col items-center justify-center w-12 h-12 rounded-xl transition ${
            activeTab === 'merchants' ? 'text-emerald-700 bg-emerald-50 scale-105 font-bold' : 'text-slate-400 hover:text-slate-700'
          }`}
          title="ประวัติสัญญาแม่ค้า"
        >
          <Users className="h-5 w-5" />
          <span className="text-4xs mt-1 font-semibold">แม่ค้าเช่า</span>
        </button>

        <button
          onClick={() => setActiveTab('attendance')}
          className={`flex flex-col items-center justify-center w-12 h-12 rounded-xl transition ${
            activeTab === 'attendance' ? 'text-emerald-700 bg-emerald-50 scale-105 font-bold' : 'text-slate-400 hover:text-slate-700'
          }`}
          title="เช็คอินรายวัน"
        >
          <CalendarCheck className="h-5 w-5" />
          <span className="text-4xs mt-1 font-semibold">เช็คเงินสด</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center justify-center w-12 h-12 rounded-xl transition ${
            activeTab === 'settings' ? 'text-emerald-700 bg-emerald-50 scale-105 font-bold' : 'text-slate-400 hover:text-slate-700'
          }`}
          title="ตั้งค่าเชื่อมต่อ"
        >
          <Settings className="h-5 w-5" />
          <span className="text-4xs mt-1 font-semibold">ตั้งค่า</span>
        </button>
      </nav>



            {/* --- 11. MODAL: STALL FORM --- */}
      {isStallModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs animate-fade-in" id="stall-editor-modal">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-semibold text-slate-800">
                {editingStall ? `แก้ไขแผงค้า ${editingStall.number}` : 'เพิ่มแผงค้าใหม่'}
              </h3>
              <button 
                onClick={() => { setIsStallModalOpen(false); setEditingStall(null); }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-50 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStall} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-2xs font-semibold text-slate-600 uppercase mb-1.5">หมายเลขแผงค้า (เช่น A01)</label>
                  <input
                    type="text"
                    required
                    placeholder="ระบุเลขแผงค้า"
                    value={stallForm.number}
                    onChange={(e) => setStallForm({ ...stallForm, number: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500"
                    id="input-stall-number"
                  />
                </div>
                <div>
                  <label className="block text-2xs font-semibold text-slate-600 uppercase mb-1.5">โซนจำหน่ายของตลาด</label>
                  <select
                    value={stallForm.zone}
                    onChange={(e) => setStallForm({ ...stallForm, zone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500 bg-white"
                  >
                    <option value="อาหารสด / ผักผลไม้">อาหารสด / ผักผลไม้</option>
                    <option value="อาหารปรุงสำเร็จ">อาหารปรุงสำเร็จ</option>
                    <option value="เสื้อผ้า / แฟชั่น">เสื้อผ้า / แฟชั่น</option>
                    <option value="กิ๊ฟช็อป / เบ็ดเตล็ด">กิ๊ฟช็อป / เบ็ดเตล็ด</option>
                    <option value="มินิมาร์ท / ร้านหลัก">มินิมาร์ท / ร้านหลัก</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-2xs font-semibold text-slate-600 uppercase mb-1.5">ขนาดแผง (ตรม.)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={stallForm.sizeSqm}
                    onChange={(e) => setStallForm({ ...stallForm, sizeSqm: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-700 outline-none"
                    id="input-stall-size"
                  />
                </div>
                <div>
                  <label className="block text-2xs font-semibold text-slate-600 uppercase mb-1.5">ลักษณะสัญญา</label>
                  <select
                    value={stallForm.rentType}
                    onChange={(e) => setStallForm({ ...stallForm, rentType: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-700 outline-none bg-white"
                  >
                    <option value="daily">รายวัน</option>
                    <option value="monthly">รายเดือน</option>
                    <option value="yearly">รายปี</option>
                  </select>
                </div>
                <div>
                  <label className="block text-2xs font-semibold text-slate-600 uppercase mb-1.5">ราคาค่าเช่า (฿)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={stallForm.rentPrice}
                    onChange={(e) => setStallForm({ ...stallForm, rentPrice: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-700 outline-none"
                    id="input-stall-price"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { setIsStallModalOpen(false); setEditingStall(null); }}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  บันทึกข้อมูลแผงค้า
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- 11.5 MODAL: DAILY CASUAL ALLOCATION (WALK-IN) --- */}
      {isCasualAllocModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs animate-fade-in" id="casual-alloc-modal">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-bold text-slate-800">
                ⚡ จัดสรรแผงเช่ารายวัน & บันทึกยอดแม่ค้าขาจร (Walk-In)
              </h3>
              <button 
                onClick={() => setIsCasualAllocModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-50 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCasualAlloc} className="space-y-4 text-xs">
              {/* STALL SELECTION */}
              <div>
                <label className="block text-2xs font-semibold text-slate-600 uppercase mb-1.5">
                  เลือกแผงค้าว่างในตลาดวันนี้
                </label>
                <select
                  value={casualAllocForm.stallId}
                  onChange={(e) => {
                    const id = e.target.value;
                    const s = stalls.find(st => st.id === id);
                    if (s) {
                      let price = s.rentPrice;
                      if (s.rentType === 'monthly') price = Math.round(price / 30);
                      else if (s.rentType === 'yearly') price = Math.round(price / 365);
                      setCasualAllocForm({ ...casualAllocForm, stallId: id, amountPaid: price });
                    } else {
                      setCasualAllocForm({ ...casualAllocForm, stallId: id });
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-800 bg-white outline-indigo-500"
                  required
                >
                  <option value="">-- เลือกแผงว่างวันนี้ --</option>
                  {vacantStallsToday.map(s => {
                    let dRate = s.rentPrice;
                    if (s.rentType === 'monthly') dRate = Math.round(s.rentPrice / 30);
                    else if (s.rentType === 'yearly') dRate = Math.round(s.rentPrice / 365);
                    return (
                      <option key={s.id} value={s.id}>
                        แผง {s.number} ({s.zone}) | ค่าเช่า {translateRentType(s.rentType)} {s.rentPrice}฿ (~รายวัน ฿{dRate})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* MERCHANT MODE */}
              <div>
                <label className="block text-2xs font-semibold text-slate-605 uppercase mb-1.5">
                  รูปแบบข้อมูลประวัติแม่ค้าขาจร
                </label>
                <div className="flex items-center gap-4 mb-3">
                  <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                    <input 
                      type="radio" 
                      name="casualMode" 
                      checked={casualAllocForm.merchantMode === 'new'} 
                      onChange={() => setCasualAllocForm({ ...casualAllocForm, merchantMode: 'new' })}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>ประเภทลงทะเบียนใหม่</span>
                  </label>
                  {merchants.filter(m => m.isCasual).length > 0 && (
                    <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                      <input 
                        type="radio" 
                        name="casualMode" 
                        checked={casualAllocForm.merchantMode === 'existing'} 
                        onChange={() => setCasualAllocForm({ ...casualAllocForm, merchantMode: 'existing' })}
                        className="text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>เลือกจากประวัติขาจรเดิม</span>
                    </label>
                  )}
                </div>

                {casualAllocForm.merchantMode === 'existing' ? (
                  <div>
                    <label className="block text-3xs font-semibold text-slate-500 mb-1">เลือกชื่อจากฐานข้อมูลขาจร</label>
                    <select
                      value={casualAllocForm.merchantId}
                      onChange={(e) => setCasualAllocForm({ ...casualAllocForm, merchantId: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 bg-white"
                      required
                    >
                      <option value="">-- เลือกแม่ค้าขาจรเดิม --</option>
                      {merchants.filter(m => m.isCasual).map(m => (
                        <option key={m.id} value={m.id}>
                          {m.name} {m.phone !== '-' ? `(${m.phone})` : ''} {m.lineId ? `[Line: ${m.lineId}]` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                    <div>
                      <label className="block text-3xs font-bold text-slate-500 mb-1">ชื่อ-นามสกุลแม่ค้าขาจร</label>
                      <input
                        type="text"
                        placeholder="ระบุชื่อหรือฉายาเพื่อจดจำ"
                        value={casualAllocForm.newName}
                        onChange={(e) => setCasualAllocForm({ ...casualAllocForm, newName: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white outline-indigo-500 text-slate-800"
                        required
                        id="walkin-new-name"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-3xs font-bold text-slate-500 mb-1">เบอร์ติดต่อ (ถ้ามี)</label>
                        <input
                          type="text"
                          placeholder="เช่น 081-XXXX"
                          value={casualAllocForm.newPhone}
                          onChange={(e) => setCasualAllocForm({ ...casualAllocForm, newPhone: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white outline-indigo-500 text-slate-800"
                          id="walkin-new-phone"
                        />
                      </div>
                      <div>
                        <label className="block text-3xs font-bold text-slate-500 mb-1">ช่องทาง LINE ID (ถ้ามี)</label>
                        <input
                          type="text"
                          placeholder="เช่น line_user"
                          value={casualAllocForm.newLineId}
                          onChange={(e) => setCasualAllocForm({ ...casualAllocForm, newLineId: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white outline-indigo-500 text-slate-800"
                          id="walkin-new-line"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* PAYMENT ENTRY: AMOUNT & STATUS */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-2xs font-semibold text-slate-600 uppercase mb-1.5">
                    จำนวนค่าเช่าโอนจ่ายจริงรายวัน (฿)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={casualAllocForm.amountPaid}
                    onChange={(e) => setCasualAllocForm({ ...casualAllocForm, amountPaid: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-2xs font-semibold text-slate-600 uppercase mb-1.5">
                    สถานะชำระเงินรายวัน
                  </label>
                  <select
                    value={casualAllocForm.paymentStatus}
                    onChange={(e) => setCasualAllocForm({ ...casualAllocForm, paymentStatus: e.target.value as 'paid' | 'pending' | 'unpaid' })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 bg-white"
                  >
                    <option value="paid">จ่ายเงินครบแล้ว (Paid)</option>
                    <option value="pending">ค้างยอด/โอนบางส่วน (Pending)</option>
                    <option value="unpaid">ยังไม่ได้จ่าย (Unpaid)</option>
                  </select>
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCasualAllocModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  บันทึกและเช็คอินรายวัน
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- 12. MODAL: MERCHANT / LEASE CONTRACT FORM --- */}
      {isMerchantModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs animate-fade-in" id="merchant-editor-modal">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-semibold text-slate-800">
                {editingMerchant ? `ปรับปรุงสัญญาเช่า: ${editingMerchant.name}` : 'ทำสัญญาและปล่อยเช่าแผงให้กับแม่ค้า'}
              </h3>
              <button 
                onClick={() => { setIsMerchantModalOpen(false); setEditingMerchant(null); }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-50 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMerchant} className="space-y-4">
              <div>
                <label className="block text-2xs font-semibold text-slate-600 uppercase mb-1.5">ชื่อ-นามสกุลจริง ของแม่ค้า</label>
                <input
                  type="text"
                  required
                  placeholder="ระบุชื่อแม่ค้า / ชื่อร้านค้าหลัก"
                  value={merchantForm.name}
                  onChange={(e) => setMerchantForm({ ...merchantForm, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500"
                  id="input-merchant-name"
                />
              </div>

              <div>
                <label className="block text-2xs font-semibold text-slate-600 uppercase mb-1.5 font-sans">ประเภทคนค้าเช่า (Merchant Type)</label>
                <div className="grid grid-cols-2 gap-3">
                  <label className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition ${!merchantForm.isCasual ? 'border-emerald-500 bg-emerald-50/20 text-emerald-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                    <input 
                      type="radio" 
                      name="merchantType" 
                      checked={!merchantForm.isCasual} 
                      onChange={() => setMerchantForm({ ...merchantForm, isCasual: false })}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>แม่ค้าประจำ (คู่สัญญา)</span>
                  </label>
                  <label className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition ${merchantForm.isCasual ? 'border-indigo-500 bg-indigo-50/20 text-indigo-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                    <input 
                      type="radio" 
                      name="merchantType" 
                      checked={merchantForm.isCasual} 
                      onChange={() => setMerchantForm({ ...merchantForm, isCasual: true, stallId: '' })}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>แม่ค้าขาจร (Walk-In)</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-2xs font-semibold text-slate-600 uppercase mb-1.5">เบอร์โทรศัพท์ติดต่อ</label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น 081-XXXX-XXX"
                    value={merchantForm.phone}
                    onChange={(e) => setMerchantForm({ ...merchantForm, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500"
                    id="input-merchant-phone"
                  />
                </div>

                <div>
                  <label className="block text-2xs font-semibold text-slate-600 uppercase mb-1.5">ไอดีไลน์ / ช่องทางติดต่อ LINE</label>
                  <input
                    type="text"
                    placeholder="เช่น line_id หรือ เบอร์โทร"
                    value={merchantForm.lineId}
                    onChange={(e) => setMerchantForm({ ...merchantForm, lineId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500"
                    id="input-merchant-line"
                  />
                </div>
              </div>

              <div>
                <label className="block text-2xs font-semibold text-slate-600 uppercase mb-1.5">เลือกห้องแผงที่จะเช่า</label>
                {merchantForm.isCasual ? (
                  <div className="rounded-xl border border-indigo-100 bg-indigo-50/20 px-3.5 py-2.5 text-2xs text-indigo-800 leading-relaxed font-semibold">
                    💡 <strong>แม่ค้าขาจร (Walk-In)</strong> จะยังไม่มีแผงประจำถาวรกดจองในระบบหลัก โดยผู้ดูแลตลาดสามารถจัดสรรและจับแผงว่างชั่วคราวให้เขาได้โดยตรงจากแท็บ "บันทึกการมาตลาด" ในวันและรอบขายที่มาทำงานจริง
                  </div>
                ) : editingMerchant ? (
                  <select
                    value={merchantForm.stallId}
                    onChange={(e) => setMerchantForm({ ...merchantForm, stallId: e.target.value })}
                    className="w-full rounded-xl border border-slate-250 bg-slate-100 px-3.5 py-2 text-sm text-slate-700 outline-none cursor-not-allowed"
                    disabled
                  >
                    {stalls.map(s => (
                      <option key={s.id} value={s.id}>แผง {s.number} ({s.zone})</option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={merchantForm.stallId}
                    onChange={(e) => setMerchantForm({ ...merchantForm, stallId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-800 outline-none bg-white focus:border-emerald-500"
                    id="input-merchant-stall"
                  >
                    <option value="">-- เลือกแผงที่ว่าง --</option>
                    {stalls.map(s => {
                      const statusTag = s.status === 'occupied' ? ' [ไม่ว่าง]' : ' [ว่าง]';
                      return (
                        <option key={s.id} value={s.id} disabled={s.status === 'occupied'}>
                          {s.number} - {s.zone} ({translateRentType(s.rentType)} ฿{s.rentPrice}){statusTag}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-2xs font-semibold text-slate-600 uppercase mb-1.5">เงินล่วงหน้ารองรับค่ามัดจำแผง (฿)</label>
                  <input
                    type="number"
                    min="0"
                    value={merchantForm.depositAmount}
                    onChange={(e) => setMerchantForm({ ...merchantForm, depositAmount: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-700 outline-none"
                    id="input-merchant-deposit"
                  />
                </div>

                <div>
                  <label className="block text-2xs font-semibold text-slate-600 uppercase mb-1.5">วันที่ตกลงเซ็นและลงจองสัญญา</label>
                  <input
                    type="date"
                    required
                    value={merchantForm.startDate}
                    onChange={(e) => setMerchantForm({ ...merchantForm, startDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-700 outline-none"
                    id="input-merchant-startdate"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { setIsMerchantModalOpen(false); setEditingMerchant(null); }}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  {editingMerchant ? 'บันทึกการปรับปรุง' : 'ลงทะเบียนบันทึกสัญญา'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- 13. CUSTOM REUSABLE CONFIRMATION DIALOG --- */}
      {confirmDialog && confirmDialog.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs animate-fade-in" id="custom-confirm-dialog">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-full ${confirmDialog.isDanger ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'}`}>
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-slate-800">
                {confirmDialog.title}
              </h3>
            </div>

            <p className="text-xs text-slate-550 leading-relaxed whitespace-pre-wrap">
              {confirmDialog.message}
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setConfirmDialog(null);
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-2xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                {confirmDialog.cancelText || 'ยกเลิก'}
              </button>
              <button
                type="button"
                onClick={confirmDialog.onConfirm}
                className={`rounded-xl px-4 py-2 text-2xs font-semibold text-white transition cursor-pointer ${
                  confirmDialog.isDanger 
                    ? 'bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-100' 
                    : 'bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-100'
                }`}
                id="btn-confirm-dialog-confirm"
              >
                {confirmDialog.confirmText || 'ยืนยัน'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Elegant Minimal Footer */}
      <footer className="w-full border-t border-slate-100 bg-white px-6 py-6 text-center text-xs text-slate-400">
        <div className="mx-auto max-w-7xl">
          <p>© 2026 ตลาดนัดรวมใจ. ระบบจัดการความพร้อมของสรุปโครงข่ายพื้นที่ตลาดไทย พัฒนาโดย AI Studio Build</p>
        </div>
      </footer>
    </div>
  );
}
