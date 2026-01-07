import React, { useEffect, useState } from 'react';
import { MenuItem, TextField, Button, Typography, Paper } from '@mui/material';
import StorageIcon from '@mui/icons-material/Storage'; // Icon for history
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutline';
import { mapperService } from '../api/mapperService';

interface Props {
  session: any;
  onViewHistory?: () => void;
}

export const SelectionStep: React.FC<Props> = ({ session, onViewHistory }) => {
  const [sourceSystems, setSourceSystems] = useState<any[]>([]);
  const [sourceTables, setSourceTables] = useState<any[]>([]);
  const [targetTables, setTargetTables] = useState<any[]>([]);

  useEffect(() => {
    const initData = async () => {
      try {
        const [sysRes, tgtRes] = await Promise.all([
          mapperService.getSourceSystems(),
          mapperService.getTargetTables()
        ]);
        setSourceSystems(sysRes.data);
        setTargetTables(tgtRes.data);

        if (session.selection.selectedSourceSys) {
          const tblRes = await mapperService.getSourceTables(session.selection.selectedSourceSys);
          setSourceTables(tblRes.data);
        }
      } catch (e) { console.error(e); }
    };
    initData();
  }, []);

  const handleSystemChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const sysId = parseInt(e.target.value);
    session.selection.setSelectedSourceSys(sysId);
    
    const res = await mapperService.getSourceTables(sysId);
    setSourceTables(res.data);
    session.selection.setSelectedSourceTable(null);
  };

  const safeSysValue = sourceSystems.some(s => s.id === session.selection?.selectedSourceSys) 
    ? session.selection.selectedSourceSys 
    : '';

  // Check if tables are selected to enable buttons
  const canProceed = session.selection?.selectedSourceTable && session.selection?.selectedTargetTable;

  return (
    <div className="max-w-2xl mx-auto mt-8">
      <Typography variant="h6" className="font-bold text-[#008080] mb-4">
        Step 1: Select Tables
      </Typography>
      
      <Paper elevation={1} className="p-8 flex flex-col gap-6">
        
        {/* Source System */}
        <TextField
          select
          label="Source System"
          value={safeSysValue}
          onChange={handleSystemChange}
          fullWidth
          className="bg-white"
        >
          {sourceSystems.map((sys) => (
            <MenuItem key={sys.id} value={sys.id}>{sys.system_name}</MenuItem>
          ))}
        </TextField>

        {/* Source Table */}
        <TextField
          select
          label="Source Table"
          value={session.selection?.selectedSourceTable?.id || ''}
          onChange={(e) => {
             const tbl = sourceTables.find(t => t.id === parseInt(e.target.value));
             session.selection.setSelectedSourceTable(tbl);
          }}
          fullWidth
          disabled={!session.selection?.selectedSourceSys}
          className="bg-white"
        >
          {sourceTables.map((tbl) => (
            <MenuItem key={tbl.id} value={tbl.id}>{tbl.table_name}</MenuItem>
          ))}
        </TextField>

        {/* Target Table */}
        <TextField
          select
          label="Target Table"
          value={session.selection?.selectedTargetTable?.id || ''}
          onChange={(e) => {
             const tbl = targetTables.find(t => t.id === parseInt(e.target.value));
             session.selection.setSelectedTargetTable(tbl);
          }}
          fullWidth
          className="bg-white"
        >
          {targetTables.map((tbl) => (
            <MenuItem key={tbl.id} value={tbl.id}>{tbl.target_table_name}</MenuItem>
          ))}
        </TextField>

        <div className="flex gap-3 mt-4">
            <Button 
              variant="outlined" 
              size="large"
              fullWidth
              startIcon={<StorageIcon />}
              disabled={!canProceed}
              onClick={onViewHistory}
              className="border-gray-300 text-gray-600 hover:bg-gray-50 capitalize font-bold"
            >
              View History
            </Button>

            <Button 
              variant="contained" 
              size="large"
              fullWidth
              startIcon={<PlayCircleOutlineIcon />}
              disabled={!canProceed}
              onClick={session.handleNext}
              className="bg-[#008080] hover:bg-[#006666] capitalize font-bold shadow-none"
            >
              Start Mapping
            </Button>
        </div>
      </Paper>
    </div>
  );
};