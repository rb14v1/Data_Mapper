import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, Typography, IconButton, Divider,
  FormControlLabel, Radio, TextField, Button, LinearProgress, Chip, Checkbox
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import SkipNextIcon from '@mui/icons-material/SkipNext';
import FastForwardIcon from '@mui/icons-material/FastForward';

interface Props {
  isOpen: boolean;
  row: any;
  index: number;
  total: number;
  onClose: () => void;
  onSkip: () => void;
  onSkipAll: () => void;
  onResolve: (decision: string, field: string, val: string, teach: boolean) => void;
}

export const ConflictWizard: React.FC<Props> = ({
  isOpen, row, index, total, onClose, onSkip, onSkipAll, onResolve
}) => {
  const [decision, setDecision] = useState('SOURCE');
  const [manualValue, setManualValue] = useState('');
  const [field, setField] = useState('');
  const [teachRule, setTeachRule] = useState(false);

  const conflictKeys = row?.conflict_details ? Object.keys(row.conflict_details) : [];
  const currentConflictIndex = conflictKeys.indexOf(field) + 1;
  const totalConflictsInRow = conflictKeys.length;

  useEffect(() => {
    if (row) {
      const keys = row.conflict_details ? Object.keys(row.conflict_details) : [];
      const targetField = keys.length > 0 ? keys[0] : Object.keys(row.final_data)[0];
      setField(targetField);
      setDecision('SOURCE');
      setManualValue('');
      setTeachRule(false);
    }
  }, [row, index]);

  if (!row) return null;

  const getValues = () => {
    if (row.conflict_details && row.conflict_details[field]) {
      return { src: row.conflict_details[field].source, tgt: row.conflict_details[field].target };
    }
    return { src: row.final_data[field], tgt: null };
  };
  const { src, tgt } = getValues();
  const displaySrc = src === '' || src === null ? '(Empty)' : src;
  const displayTgt = tgt === '' || tgt === null ? '(Empty)' : tgt;
  const isTargetMissing = tgt === null || tgt === undefined;
  const isPartial = row.conflict_status === 'PARTIAL';
  
  const isWizardMode = index >= 0;
  const progressVal = total > 0 ? ((index + 1) / total) * 100 : 0;

  return (
    <Dialog open={isOpen} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ className: 'rounded-xl overflow-hidden' }}>
      
      {/* HEADER */}
      <div className={`px-6 py-4 border-b flex justify-between items-center ${isPartial ? 'bg-orange-50 border-orange-200' : 'bg-red-50 border-red-200'}`}>
        <div>
          <div className="flex items-center gap-2 mb-1">
             {isPartial ? <AutoFixHighIcon className="text-orange-600" /> : <WarningAmberIcon className="text-red-600" />}
             <Typography variant="h6" className={`font-bold ${isPartial ? 'text-orange-800' : 'text-red-800'}`}>
               {isWizardMode ? `Conflict ${index + 1} of ${total}` : 'Edit Value'}
             </Typography>
          </div>
          
          <div className="flex gap-2 mt-2 items-center flex-wrap">
            {/* ✅ ROW ID BADGE */}
            <Chip 
                label={`Row ID: #${row.id}`} 
                size="small" 
                className="bg-white border border-gray-300 font-bold text-gray-600 h-6 text-xs" 
            />
            
            <span className="text-gray-400 text-xs">|</span>

            <Typography variant="caption" className="text-gray-500 font-bold uppercase">Field:</Typography>
            <Chip label={field} size="small" className="font-bold uppercase tracking-wider bg-white border border-gray-300 h-6 text-xs" />
            
            {totalConflictsInRow > 1 && (
                <Chip 
                    label={`${currentConflictIndex} / ${totalConflictsInRow}`} 
                    size="small" 
                    className="bg-[#008080] text-white font-bold h-6 text-[10px]"
                />
            )}
          </div>
        </div>

        <IconButton size="small" onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <CloseIcon />
        </IconButton>
      </div>

      {isWizardMode && <LinearProgress variant="determinate" value={progressVal} color={isPartial ? "warning" : "error"} className="h-1" />}

      <DialogContent className="p-6 bg-gray-50">
        <div className="flex items-center gap-4 mb-6">
          {/* SOURCE CARD */}
          <div className={`flex-1 p-4 rounded-lg border bg-white cursor-pointer relative shadow-sm transition-all ${decision === 'SOURCE' ? 'ring-2 ring-[#008080] border-[#008080]' : 'hover:border-gray-400'}`} onClick={() => setDecision('SOURCE')}>
            <Typography variant="caption" className="text-gray-500 font-bold uppercase tracking-wide">Source (New)</Typography>
            <div className="font-medium text-sm break-all mt-1 text-gray-800">{displaySrc}</div>
            <Radio checked={decision === 'SOURCE'} className="absolute top-1 right-1 p-0 text-[#008080]" size="small" />
          </div>
          
          <CompareArrowsIcon className="text-gray-400" />
          
          {/* TARGET CARD */}
          <div className={`flex-1 p-4 rounded-lg border bg-white cursor-pointer relative shadow-sm transition-all ${decision === 'TARGET' ? 'ring-2 ring-[#008080] border-[#008080]' : 'hover:border-gray-400'}`} onClick={() => !isTargetMissing && setDecision('TARGET')}>
            <Typography variant="caption" className="text-gray-500 font-bold uppercase tracking-wide">Target (Old)</Typography>
            <div className={`font-medium text-sm break-all mt-1 ${isTargetMissing ? 'text-gray-400 italic' : 'text-gray-800'}`}>{isTargetMissing ? 'N/A' : displayTgt}</div>
            {!isTargetMissing && <Radio checked={decision === 'TARGET'} className="absolute top-1 right-1 p-0 text-[#008080]" size="small" />}
          </div>
        </div>

        <Divider className="mb-4" />

        {/* MANUAL INPUT */}
        <div className="space-y-3">
           <FormControlLabel 
             control={<Radio checked={decision === 'MANUAL'} onChange={() => setDecision('MANUAL')} size="small" className={decision === 'MANUAL' ? 'text-[#008080]' : ''} />} 
             label={<span className="text-sm font-medium text-gray-700">Enter Custom Value</span>} 
           />
           {decision === 'MANUAL' && (
             <TextField fullWidth size="small" value={manualValue} onChange={(e) => setManualValue(e.target.value)} autoFocus className="bg-white" placeholder="Type here..." />
           )}
           <div className="flex justify-end pt-2">
             <FormControlLabel 
               control={<Checkbox checked={teachRule} onChange={(e) => setTeachRule(e.target.checked)} size="small" color="success" disabled={decision === 'MANUAL'} />} 
               label={<Typography variant="caption" className="text-gray-600"><strong>Brain Mode:</strong> Remember for future?</Typography>} 
             />
           </div>
        </div>
      </DialogContent>

      {/* FOOTER */}
      <div className="p-4 px-6 flex justify-between items-center bg-white border-t">
        <div className="flex gap-2">
            {isWizardMode && (
                <Button 
                    onClick={onSkipAll} 
                    startIcon={<FastForwardIcon />}
                    size="small" 
                    className="text-gray-500 hover:bg-gray-50 font-bold capitalize text-xs"
                >
                    Skip All
                </Button>
            )}
            <Button onClick={onSkip} startIcon={<SkipNextIcon />} size="small" className="text-gray-500 hover:bg-gray-50 font-bold capitalize text-xs">Skip</Button>
        </div>

        <div className="flex gap-3">
            <Button onClick={onClose} className="text-gray-500 font-bold capitalize">Cancel</Button>
            <Button 
                onClick={() => onResolve(decision, field, manualValue, teachRule)} 
                variant="contained" 
                endIcon={currentConflictIndex < totalConflictsInRow ? <ArrowForwardIcon /> : <CheckCircleIcon />}
                className="bg-[#008080] hover:bg-[#006666] font-bold capitalize shadow-none px-6"
            >
            {currentConflictIndex < totalConflictsInRow ? 'Next Field' : 'Save & Next'}
            </Button>
        </div>
      </div>
    </Dialog>
  );
};