import React, { useEffect, useState } from 'react';
import { MenuItem, TextField, Button, Typography, Paper } from '@mui/material';
import { mapperService } from '../api/mapperService';

interface Props {
  session: any;
}

export const SelectionStep: React.FC<Props> = ({ session }) => {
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

  const safeSysValue = sourceSystems.some(s => s.id === session.selection.selectedSourceSys) 
    ? session.selection.selectedSourceSys 
    : '';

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
          value={session.selection.selectedSourceTable?.id || ''}
          onChange={(e) => {
             const tbl = sourceTables.find(t => t.id === parseInt(e.target.value));
             session.selection.setSelectedSourceTable(tbl);
          }}
          fullWidth
          disabled={!session.selection.selectedSourceSys}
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
          value={session.selection.selectedTargetTable?.id || ''}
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

        <Button 
          variant="contained" 
          size="large"
          fullWidth
          disabled={!session.selection.selectedSourceTable || !session.selection.selectedTargetTable}
          onClick={session.handleNext}
          className="mt-4 bg-[#008080] hover:bg-[#006666]"
        >
          Start Mapping Process
        </Button>
      </Paper>
    </div>
  );
};