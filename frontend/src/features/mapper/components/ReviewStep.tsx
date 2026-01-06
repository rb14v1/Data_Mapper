import React from 'react';
import { Snackbar, Alert, Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography } from '@mui/material';
import { useReviewLogic } from '../hooks/useReviewLogic';
import { ReviewHeader } from './ReviewStep/ReviewHeader';
import { ReviewGrid } from './ReviewStep/ReviewGrid';
import { ConflictWizard } from './ReviewStep/ConflictWizard';

interface Props {
  session: any;
}

export const ReviewStep: React.FC<Props> = ({ session }) => {
  const {
    wizardIndex,
    isWizardOpen,
    activeRow,
    remainingConflicts,
    totalWizardItems,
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
  } = useReviewLogic(session);

  return (
    <div className="space-y-6">
      <ReviewHeader 
        targetName={session.selection.selectedTargetTable?.target_table_name}
        conflictCount={remainingConflicts}
        hasData={session.data.finalData.length > 0}
        onResolveAll={startWizard}
        onClear={() => setClearDialogOpen(true)}
        onCommit={commitToDb}
      />

      <ReviewGrid 
        data={session.data.finalData} 
        onEdit={(row) => setManualRow(row)} 
      />

      <ConflictWizard
        isOpen={!!activeRow}
        row={activeRow}
        index={isWizardOpen ? wizardIndex : -1}
        total={totalWizardItems}
        onClose={closeWizard}
        onResolve={resolveConflict}
        onSkip={skipConflict}
        onSkipAll={skipAll}
      />

      {/* Clear Dialog */}
      <Dialog 
        open={isClearDialogOpen} 
        onClose={() => setClearDialogOpen(false)}
        PaperProps={{ className: 'rounded-lg p-2' }}
      >
        <DialogTitle className="text-red-700 font-bold">⚠️ Clear All Mapped Data?</DialogTitle>
        <DialogContent>
          <Typography className="text-gray-600">
            Are you sure you want to wipe the table? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions className="p-4">
          <Button onClick={() => setClearDialogOpen(false)} className="text-gray-500 font-bold">Cancel</Button>
          <Button onClick={clearTable} variant="contained" className="bg-red-600 hover:bg-red-700 font-bold shadow-none">
            Yes, Clear Table
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar 
        open={toast.open} 
        autoHideDuration={4000} 
        onClose={() => setToast({ ...toast, open: false })} 
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }} 
        className="mt-16"
      >
        <Alert severity={toast.severity} onClose={() => setToast({ ...toast, open: false })} variant="filled" className="font-bold shadow-lg">
          {toast.msg}
        </Alert>
      </Snackbar>
    </div>
  );
};