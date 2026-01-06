import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, Typography, IconButton, Divider,
  RadioGroup, FormControlLabel, Radio, TextField, Button, LinearProgress, Chip
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SkipNextIcon from '@mui/icons-material/SkipNext';

interface Props {
  isOpen: boolean;
  row: any;
  index: number;
  total: number;
  onClose: () => void;
  onSkip: () => void;
  onSkipAll: () => void;
  onResolve: (decision: string, val: string, field: string) => void;
}

export const ConflictWizard: React.FC<Props> = ({
  isOpen, row, index, total, onClose, onSkip, onSkipAll, onResolve
}) => {
  const [decision, setDecision] = useState('SOURCE');
  const [manualValue, setManualValue] = useState('');
  const [field, setField] = useState('');

  useEffect(() => {
    if (row) {
      const conflictKeys = row.conflict_details ? Object.keys(row.conflict_details) : [];
      const targetField = conflictKeys.length > 0 ? conflictKeys[0] : Object.keys(row.final_data)[0];
      setField(targetField);
      setDecision('SOURCE');
      setManualValue('');
    }
  }, [row]);

  if (!row) return null;

  const getValues = () => {
    if (row.conflict_details?.[field]) {
      return {
        src: row.conflict_details[field].source,
        tgt: row.conflict_details[field].target
      };
    }
    return { src: row.final_data[field], tgt: 'N/A' };
  };
  const { src, tgt } = getValues();

  const isWizardMode = index >= 0;
  const progressVal = isWizardMode ? ((index + 1) / total) * 100 : 0;

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{ className: 'rounded-xl overflow-hidden' }}
    >

      {/* HEADER - Orange Theme */}
      <div className="bg-orange-50 px-6 py-4 flex justify-between items-center border-b border-orange-200">
        <div className="flex items-center gap-3">
          <WarningAmberIcon className="text-orange-600" />
          <Typography variant="h6" className="text-orange-800 font-bold">
            {isWizardMode ? `Conflict ${index + 1} of ${total}` : 'Edit Value'}
          </Typography>
          <Chip
            label={`Field: ${field}`}
            size="small"
            className="bg-orange-500 text-white font-bold uppercase tracking-wider h-6"
          />
        </div>

        <div className="flex items-center">
          {isWizardMode && (
            <Button size="small" onClick={onSkipAll} className="text-orange-700 mr-2 capitalize font-bold hover:bg-orange-100">
              Skip All
            </Button>
          )}
          <IconButton size="small" onClick={onClose} className="text-gray-500 hover:text-gray-700"><CloseIcon /></IconButton>
        </div>
      </div>

      {/* PROGRESS BAR */}
      {isWizardMode && <LinearProgress variant="determinate" value={progressVal} color="warning" className="h-1" />}

      <DialogContent className="p-8 bg-gray-50">
        {/* COMPARISON BOX */}
        <div className="flex items-stretch gap-6 mb-8">
          <div className="flex-1 bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
            <Typography variant="caption" className="text-gray-400 font-bold uppercase mb-2 block tracking-wide">
              INCOMING SOURCE
            </Typography>
            <div className="p-3 bg-gray-50 rounded border border-gray-200 font-mono text-gray-800 text-lg">
              {src}
            </div>
          </div>

          <div className="flex items-center justify-center">
            <CompareArrowsIcon className="text-gray-300 text-4xl" />
          </div>

          <div className="flex-1 bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
            <Typography variant="caption" className="text-red-600 font-bold uppercase mb-2 block tracking-wide">
              CURRENT MAPPED
            </Typography>
            <div className="p-3 bg-white rounded border border-red-200 font-mono text-red-600 text-lg">
              {tgt}
            </div>
          </div>
        </div>

        <Divider className="mb-6 opacity-60" />

        {/* DECISION AREA */}
        <Typography variant="subtitle1" className="font-bold text-gray-800 mb-4">Resolution Action</Typography>
        <RadioGroup value={decision} onChange={(e) => setDecision(e.target.value)}>

          {/* Option 1: Source */}
          <div className={`mb-3 transition-all rounded-lg border ${decision === 'SOURCE' ? 'border-[#008080] bg-[#E0F2F1] shadow-sm' : 'border-gray-200 bg-white'}`}>
            <FormControlLabel
              value="SOURCE"
              control={<Radio className={`${decision === 'SOURCE' ? 'text-[#008080]' : 'text-gray-400'}`} />}
              label={<span className={`font-medium ${decision === 'SOURCE' ? 'text-[#00695c]' : 'text-gray-600'}`}>Keep Incoming Source Value</span>}
              className="w-full py-2 px-4 m-0"
            />
          </div>

          {/* Option 2: Target */}
          <div className={`mb-3 transition-all rounded-lg border ${decision === 'TARGET' ? 'border-[#008080] bg-[#E0F2F1] shadow-sm' : 'border-gray-200 bg-white'}`}>
            <FormControlLabel
              value="TARGET"
              control={<Radio className={`${decision === 'TARGET' ? 'text-[#008080]' : 'text-gray-400'}`} />}
              label={<span className={`font-medium ${decision === 'TARGET' ? 'text-[#00695c]' : 'text-gray-600'}`}>Keep Existing Target Value</span>}
              className="w-full py-2 px-4 m-0"
            />
          </div>

          {/* Option 3: Manual */}
          <div className={`transition-all rounded-lg border ${decision === 'MANUAL' ? 'border-[#008080] bg-[#E0F2F1] shadow-sm' : 'border-gray-200 bg-white'}`}>
            <FormControlLabel
              value="MANUAL"
              control={<Radio className={`${decision === 'MANUAL' ? 'text-[#008080]' : 'text-gray-400'}`} />}
              label={<span className={`font-medium ${decision === 'MANUAL' ? 'text-[#00695c]' : 'text-gray-600'}`}>Enter Correct Value</span>}
              className="w-full py-2 px-4 m-0"
            />
            {decision === 'MANUAL' && (
              <div className="pb-4 pl-14 pr-4">
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Type correct value..."
                  value={manualValue}
                  onChange={(e) => setManualValue(e.target.value)}
                  className="bg-white"
                  autoFocus
                />
              </div>
            )}
          </div>
        </RadioGroup>
      </DialogContent>

      {/* FOOTER */}
      <div className="p-4 px-8 flex justify-end gap-4 border-t border-gray-200 bg-white">
        {isWizardMode && (
          <Button
            onClick={onSkip}
            variant="outlined"
            endIcon={<SkipNextIcon />}
            className="mr-auto border-gray-300 text-gray-500 hover:bg-gray-50 font-bold capitalize"
          >
            Skip
          </Button>
        )}

        <Button onClick={onClose} className="text-gray-500 font-bold capitalize hover:bg-gray-100">Cancel</Button>

        <Button
          variant="contained"
          onClick={() => onResolve(decision, manualValue, field)}
          endIcon={isWizardMode ? <ArrowForwardIcon /> : <CheckCircleIcon />}
          className="bg-[#008080] hover:bg-[#006666] font-bold px-8 capitalize shadow-none"
        >
          {isWizardMode ? (index === total - 1 ? 'Finish' : 'Next Conflict') : 'Save Value'}
        </Button>
      </div>
    </Dialog>
  );
};