import React, { useState } from 'react';
import { Snackbar, Alert, Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography } from '@mui/material';
import { useReviewLogic } from '../hooks/useReviewLogic';
import { ReviewHeader } from './ReviewStep/ReviewHeader';
import { ReviewGrid } from './ReviewStep/ReviewGrid';
import { ConflictWizard } from './ReviewStep/ConflictWizard';
import { EditRowModal } from './ReviewStep/EditRowModal';
import { mapperService } from '../api/mapperService';

interface Props {
  session: any;
  onCommitSuccess: () => void;
  onViewHistory: () => void;
  onMapNext: () => void; // ✅ New Prop
}

export const ReviewStep: React.FC<Props> = ({ session, onCommitSuccess, onViewHistory, onMapNext }) => {
  const {
    wizardIndex, isWizardOpen, activeRow, remainingConflicts, totalWizardItems,
    toast, isClearDialogOpen, setToast, setClearDialogOpen,
    startWizard, closeWizard, resolveConflict, skipConflict, skipAll,
    commitToDb
  } = useReviewLogic(session);

  const [isEditModalOpen, setEditModalOpen] = useState(false);
  const [currentRow, setCurrentRow] = useState<any>(null);

  const handleEditClick = (row: any) => {
    setCurrentRow(row);
    setEditModalOpen(true);
  };

  const handleRowUpdate = async (rowId: number, updatedData: any) => {
    const updatedList = session.data.finalData.map((r: any) => {
        if (r.id === rowId) {
            return { 
                ...r, 
                final_data: updatedData, 
                conflict_status: 'RESOLVED', 
                user_decision: 'MANUAL',
                conflict_details: {} 
            }; 
        }
        return r;
    });
    session.data.setFinalData(updatedList);
    setToast({ open: true, msg: "Row updated locally. Commit to save.", severity: "success" });
  };

  const handleSkipAll = async () => {
      setToast({ open: true, msg: "Saving all remaining source values...", severity: "info" });
      await skipAll();
  };

  const handleClearCurrentSession = async () => {
    try {
        const ids = session.data.finalData.map((r: any) => r.id);
        if (ids.length > 0) {
            await mapperService.deleteRows(ids);
        }
        session.data.setFinalData([]);
        setClearDialogOpen(false);
        setToast({ open: true, msg: "Current session cleared.", severity: "success" });
    } catch (e) {
        setToast({ open: true, msg: "Failed to clear session", severity: "error" });
    }
  };

  const handleCommit = () => {
      commitToDb();
      setTimeout(() => {
          onCommitSuccess();
      }, 1000);
  };

  return (
    <div className="space-y-6">
      <ReviewHeader 
        targetName={session.selection.selectedTargetTable?.target_table_name}
        conflictCount={remainingConflicts}
        hasData={session.data.finalData.length > 0}
        onResolveAll={startWizard}
        onClear={() => setClearDialogOpen(true)}
        onCommit={handleCommit}
        onViewFinal={onViewHistory}
        onMapNext={onMapNext} // ✅ Passed
      />

      <ReviewGrid 
        data={session.data.finalData} 
        onEdit={handleEditClick} 
      />

      <ConflictWizard
        isOpen={!!activeRow && !isEditModalOpen}
        row={activeRow}
        index={isWizardOpen ? wizardIndex : -1}
        total={totalWizardItems}
        onClose={closeWizard}
        onResolve={(decision, field, val, teach) => resolveConflict(decision as any, field, val, teach)}
        onSkip={skipConflict}
        onSkipAll={handleSkipAll}
      />

      <EditRowModal 
        isOpen={isEditModalOpen}
        row={currentRow}
        onClose={() => setEditModalOpen(false)}
        onSave={handleRowUpdate}
      />

      <Dialog open={isClearDialogOpen} onClose={() => setClearDialogOpen(false)}>
        <DialogTitle className="text-red-700 font-bold">Clear Current Session?</DialogTitle>
        <DialogContent>
          <Typography className="text-gray-600">
            This will remove the rows you just processed. <strong>History remains safe.</strong>
          </Typography>
        </DialogContent>
        <DialogActions className="p-4">
          <Button onClick={() => setClearDialogOpen(false)} className="font-bold text-gray-500">Cancel</Button>
          <Button onClick={handleClearCurrentSession} variant="contained" className="bg-red-600 hover:bg-red-700 font-bold">
            Clear Session
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Alert severity={toast.severity} variant="filled" className="font-bold shadow-lg">{toast.msg}</Alert>
      </Snackbar>
    </div>
  );
};