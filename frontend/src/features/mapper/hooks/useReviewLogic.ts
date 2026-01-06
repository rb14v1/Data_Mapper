import { useState, useMemo } from 'react';
import { mapperService } from '../api/mapperService';

export const useReviewLogic = (session: any) => {
  // --- STATE ---
  const [wizardQueue, setWizardQueue] = useState<number[]>([]); 
  const [wizardIndex, setWizardIndex] = useState<number>(-1);
  
  const [toast, setToast] = useState({ open: false, msg: '', severity: 'info' as any });
  const [manualRow, setManualRow] = useState<any>(null);
  const [isClearDialogOpen, setClearDialogOpen] = useState(false);

  // --- COMPUTED ---
  const remainingConflicts = useMemo(() => {
    return session.data.finalData.filter((row: any) => row.conflict_status === 'CONFLICT').length;
  }, [session.data.finalData]);

  const isWizardOpen = wizardIndex >= 0;
  
  const activeRow = useMemo(() => {
    if (manualRow) return manualRow;
    if (isWizardOpen && wizardQueue.length > 0) {
      const currentId = wizardQueue[wizardIndex];
      return session.data.finalData.find((r: any) => r.id === currentId);
    }
    return null;
  }, [manualRow, isWizardOpen, wizardQueue, wizardIndex, session.data.finalData]);

  // --- CORE HELPER: RESOLVE SINGLE ROW ---
  // Extracted this so Skip/SkipAll can reuse it without UI side effects
  const performResolve = async (rowId: number, decision: 'SOURCE' | 'TARGET' | 'MANUAL', manualValue: string, field: string) => {
    // 1. API Call
    const payload = {
      decision: decision,
      manual_data: decision === 'MANUAL' ? { [field]: manualValue } : null
    };
    await mapperService.resolveConflict(rowId, payload);

    // 2. Return the updated row object for local state merging
    // Find the current row data to get the correct value to save
    const currentRow = session.data.finalData.find((r: any) => r.id === rowId);
    let newVal = currentRow.final_data[field];
    
    if (decision === 'SOURCE' && currentRow.conflict_details?.[field]) newVal = currentRow.conflict_details[field].source;
    if (decision === 'TARGET' && currentRow.conflict_details?.[field]) newVal = currentRow.conflict_details[field].target;
    if (decision === 'MANUAL') newVal = manualValue;

    return { 
      ...currentRow, 
      conflict_status: 'RESOLVED',
      user_decision: decision,
      final_data: { ...currentRow.final_data, [field]: newVal }
    };
  };

  // --- ACTIONS ---

  const startWizard = () => {
    const conflicts = session.data.finalData
      .filter((row: any) => row.conflict_status === 'CONFLICT')
      .map((row: any) => row.id);

    if (conflicts.length === 0) {
      showToast("No conflicts to resolve!", "success");
      return;
    }
    setWizardQueue(conflicts);
    setWizardIndex(0);
  };

  const closeWizard = () => {
    setWizardIndex(-1);
    setWizardQueue([]);
    setManualRow(null);
  };

  const nextStep = () => {
    if (wizardIndex < wizardQueue.length - 1) {
      setWizardIndex(prev => prev + 1);
    } else {
      closeWizard();
      showToast("Review session completed!", "success");
    }
  };

  // --- THE UPDATED SKIP LOGIC ---

  const skipConflict = async () => {
    if (!activeRow) return;

    // "Skip" now means "Auto-Resolve as Source"
    const conflictField = activeRow.conflict_details ? Object.keys(activeRow.conflict_details)[0] : Object.keys(activeRow.final_data)[0];
    
    try {
      const updatedRow = await performResolve(activeRow.id, 'SOURCE', '', conflictField);
      
      // Update Local State
      const newData = session.data.finalData.map((r: any) => r.id === activeRow.id ? updatedRow : r);
      session.data.setFinalData(newData);
      
      // Move Next
      nextStep();
    } catch (e) {
      showToast("Failed to auto-resolve conflict", "error");
    }
  };

  const skipAll = async () => {
    if (!isWizardOpen) return;

    // Get all remaining IDs in the queue (from current index to end)
    const remainingIds = wizardQueue.slice(wizardIndex);
    
    try {
      showToast(`Auto-resolving ${remainingIds.length} items...`, "info");
      
      // Process all in parallel (or sequential if preferred)
      // We assume 'SOURCE' for all of them
      const promises = remainingIds.map(async (id) => {
        const row = session.data.finalData.find((r: any) => r.id === id);
        if (!row) return null;
        
        const field = row.conflict_details ? Object.keys(row.conflict_details)[0] : Object.keys(row.final_data)[0];
        return performResolve(id, 'SOURCE', '', field);
      });

      const results = await Promise.all(promises);
      
      // Bulk Update Local State
      const updatesMap = new Map(results.filter(r => r !== null).map((r: any) => [r.id, r]));
      
      const newData = session.data.finalData.map((r: any) => {
        return updatesMap.has(r.id) ? updatesMap.get(r.id) : r;
      });

      session.data.setFinalData(newData);
      closeWizard();
      showToast("All remaining conflicts resolved as Source!", "success");

    } catch (e) {
      console.error(e);
      showToast("Error during bulk resolve", "error");
    }
  };

  // --- MANUAL RESOLVE ---
  const resolveConflict = async (decision: string, manualValue: string, field: string) => {
    if (!activeRow) return;

    try {
      const updatedRow = await performResolve(activeRow.id, decision as any, manualValue, field);
      
      const newData = session.data.finalData.map((r: any) => r.id === activeRow.id ? updatedRow : r);
      session.data.setFinalData(newData);
      showToast("Field updated", "success");

      if (isWizardOpen) nextStep();
      else closeWizard();

    } catch (err) {
      showToast("Failed to resolve", "error");
    }
  };

  const clearTable = async () => {
    try {
      await mapperService.clearTable(
        session.selection.selectedSourceTable.table_name,
        session.selection.selectedTargetTable.target_table_name
      );
      session.data.setFinalData([]);
      setClearDialogOpen(false);
      showToast("Table cleared", "success");
    } catch (e) { showToast("Failed to clear", "error"); }
  };

  const commitToDb = async () => {
    if (remainingConflicts > 0) {
      showToast(`Resolve ${remainingConflicts} conflicts first.`, "warning");
      return;
    }
    showToast("Committed to Gold Standard!", "success");
  };

  const showToast = (msg: string, severity: 'success' | 'error' | 'warning' | 'info' = 'success') => {
    setToast({ open: true, msg, severity });
  };

  return {
    wizardIndex,
    isWizardOpen,
    activeRow,
    remainingConflicts,
    totalWizardItems: wizardQueue.length,
    toast,
    isClearDialogOpen,
    setToast,
    setManualRow,
    setClearDialogOpen,
    startWizard,
    closeWizard,
    resolveConflict,
    skipConflict,
    skipAll,
    clearTable,
    commitToDb
  };
};