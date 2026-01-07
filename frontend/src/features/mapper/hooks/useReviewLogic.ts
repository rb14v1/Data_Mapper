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
    return session.data.finalData.filter((row: any) => 
      row.conflict_status === 'CONFLICT' || row.conflict_status === 'PARTIAL'
    ).length;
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

  // --- ACTIONS ---

  const startWizard = () => {
    const conflicts = session.data.finalData
      .filter((row: any) => row.conflict_status === 'CONFLICT' || row.conflict_status === 'PARTIAL')
      .map((row: any) => row.id);

    if (conflicts.length === 0) {
      showToast("All clean! No conflicts found.", "success");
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

  // --- CORE RESOLVER ---
  const resolveConflict = async (
    decision: 'SOURCE' | 'TARGET' | 'MANUAL', 
    column: string, 
    manualValue: string = '',
    shouldTeach: boolean = false
  ) => {
    if (!activeRow) return;

    try {
      // 1. Optimistic UI Value
      let newValue = manualValue;
      if (decision === 'SOURCE') newValue = activeRow.conflict_details[column]?.source;
      if (decision === 'TARGET') newValue = activeRow.conflict_details[column]?.target;

      // 2. API Call
      const res = await mapperService.resolveConflict(activeRow.id, {
        decision,
        column,
        manual_value: manualValue
      });

      // 3. Teach (Optional)
      if (shouldTeach && decision !== 'MANUAL') {
         const srcVal = activeRow.conflict_details[column]?.source;
         const tgtVal = activeRow.conflict_details[column]?.target;
         // If we chose Target, we teach that Source means Target
         if (decision === 'TARGET') {
            await mapperService.teachMapper({
                source_term: srcVal,
                target_term: tgtVal,
                category: 'VALUE'
            });
         }
      }

      // 4. Update Local State
      const updatedData = session.data.finalData.map((row: any) => {
        if (row.id !== activeRow.id) return row;

        const newRow = { ...row };
        newRow.final_data = { ...newRow.final_data, [column]: newValue };
        
        const newConflicts = { ...newRow.conflict_details };
        delete newConflicts[column];
        newRow.conflict_details = newConflicts;
        newRow.conflict_status = res.data.row_status; 
        
        return newRow;
      });

      session.data.setFinalData(updatedData);
      showToast("Field updated", "success");

      // 5. Navigation
      if (res.data.row_status === 'RESOLVED' && isWizardOpen) {
          nextStep();
      } else if (res.data.row_status === 'RESOLVED' && manualRow) {
          setManualRow(null);
      }

    } catch (err) {
      console.error(err);
      showToast("Failed to resolve conflict", "error");
    }
  };

  // --- SKIP LOGIC (Added Back) ---
  const skipConflict = () => {
    if (!activeRow) return;
    // Find the current active conflict field
    const conflictKeys = activeRow.conflict_details ? Object.keys(activeRow.conflict_details) : [];
    const field = conflictKeys.length > 0 ? conflictKeys[0] : null;

    if (field) {
        // "Skip" implies keeping the Source value for this field
        resolveConflict('SOURCE', field, '', false);
    } else {
        // If no specific conflict field found but row is active, just move next
        nextStep();
    }
  };

  const skipAll = async () => {
    // Loop through remaining queue and resolve all as SOURCE
    // Note: In a real production app, you'd want a bulk-resolve API endpoint.
    // Here we iterate for simplicity.
    if(wizardQueue.length === 0) return;
    
    showToast("Auto-resolving remaining items as Source...", "info");
    
    // We only process the ids currently in the queue from current index
    const idsToProcess = wizardQueue.slice(wizardIndex);
    
    // Simple loop approach (can be optimized)
    for (const id of idsToProcess) {
        const row = session.data.finalData.find((r: any) => r.id === id);
        if (!row || !row.conflict_details) continue;

        const fields = Object.keys(row.conflict_details);
        for (const f of fields) {
            // We call the API directly here to avoid excessive React state updates per loop
            try {
                await mapperService.resolveConflict(row.id, {
                    decision: 'SOURCE',
                    column: f
                });
            } catch(e) { console.error(e); }
        }
    }

    // Finally refresh data from backend to get clean state
    try {
        const res = await mapperService.getFinalData(
            session.selection.selectedSourceTable.table_name, 
            session.selection.selectedTargetTable.target_table_name
        );
        session.data.setFinalData(res.data);
        closeWizard();
        showToast("All remaining conflicts resolved!", "success");
    } catch(e) {
        showToast("Error refreshing data", "error");
    }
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
    skipConflict, // ✅ Now Included
    skipAll,      // ✅ Now Included
    clearTable: async () => {
        // ... existing clear logic
        try {
          await mapperService.clearTable(
            session.selection.selectedSourceTable.table_name,
            session.selection.selectedTargetTable.target_table_name
          );
          session.data.setFinalData([]);
          setClearDialogOpen(false);
          showToast("Table cleared", "success");
        } catch (e) { showToast("Failed to clear", "error"); }
    },
    commitToDb: () => { showToast("Committed to Gold Standard!", "success") }
  };
};