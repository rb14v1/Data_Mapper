import React, { useEffect, useState } from 'react';
import { 
  Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, 
  Typography, Button, Chip, CircularProgress, Dialog, DialogTitle, 
  DialogContent, DialogActions, Switch, FormControlLabel
} from '@mui/material';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import MapIcon from '@mui/icons-material/Map';
import { mapperService } from '../features/mapper/api/mapperService';

interface Props {
  onBack: () => void;
  onMapNext?: () => void;
  sourceTable: string;
  targetTable: string;
  currentSessionIds?: number[]; 
  isReadOnly?: boolean;
}

export const FinalDataPage: React.FC<Props> = ({ 
  onBack, onMapNext, sourceTable, targetTable, 
  currentSessionIds = [], 
  isReadOnly = false
}) => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);
  
  // Default: If in "Review Mode" (we have IDs), show Current. If "History Mode", show All.
  const [showCurrent, setShowCurrent] = useState(currentSessionIds.length > 0); 

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await mapperService.getFinalData(sourceTable, targetTable);
      setData(res.data);
    } catch (e) { console.error(e); } 
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchData();
  }, [sourceTable, targetTable]);

  // --- TOGGLE LOGIC ---
  const filteredData = data.filter(row => {
    // 1. View History Mode (Step 1): Show Everything
    if (currentSessionIds.length === 0) return true;

    // 2. Review Mode (Step 3): Toggle between "Just Processed" and "Older History"
    const isCurrent = currentSessionIds.includes(row.id);
    return showCurrent ? isCurrent : !isCurrent;
  });

  const handleClearHistory = async () => {
    try {
      await mapperService.clearTable(sourceTable, targetTable);
      setData([]); 
      setConfirmClear(false);
    } catch (e) { alert("Failed to clear history"); }
  };

  const getProvenance = (row: any) => {
    if (row.conflict_status === 'NEW_ROW') return { label: `New (${row.source_table_ref})`, color: 'bg-blue-50 text-blue-700 border-blue-200' };
    if (row.user_decision === 'SOURCE') return { label: `Source (${row.source_table_ref})`, color: 'bg-teal-50 text-teal-700 border-teal-200' };
    if (row.user_decision === 'TARGET') return { label: `Target (${row.target_table_ref})`, color: 'bg-purple-50 text-purple-700 border-purple-200' };
    if (row.user_decision === 'MANUAL') return { label: 'Manual Entry', color: 'bg-gray-100 text-gray-700 border-gray-300' };
    return { label: 'Mapped', color: 'bg-green-50 text-green-700 border-green-200' };
  };

  const columns = data.length > 0 ? Object.keys(data[0].final_data) : [];
  const hasCurrentSession = currentSessionIds.length > 0;

  return (
    <div className="flex flex-col h-[85vh]">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <Typography variant="caption" className="uppercase font-bold tracking-wider text-gray-500 mb-1 block">
            {hasCurrentSession && showCurrent ? 'Current Session Data' : 'Full Historic Database'}
          </Typography>
          <Typography variant="h4" className="font-bold text-gray-800">
            Mapped Data: <span className="text-[#008080]">{targetTable}</span>
          </Typography>
        </div>
        
        <div className="flex gap-3 items-center">
          
          {/* Toggle: Only visible if we came from Review Step */}
          {hasCurrentSession && (
              <FormControlLabel
                control={<Switch checked={showCurrent} onChange={() => setShowCurrent(!showCurrent)} color="primary" />}
                label={
                    <span className={`font-bold text-sm ${!hasCurrentSession ? 'text-gray-400' : 'text-gray-600'}`}>
                        Show Current Session
                    </span>
                }
                className="mr-4 bg-gray-100 px-2 rounded-lg border border-gray-200"
              />
          )}

          {!isReadOnly && (
              <Button 
                variant="outlined" color="error" startIcon={<DeleteSweepIcon />}
                onClick={() => setConfirmClear(true)}
                className="font-bold border-red-200 text-red-600 hover:bg-red-50 capitalize"
              >
                Clear History
              </Button>
          )}
          
          {onMapNext && (
            <Button 
                variant="contained" startIcon={<MapIcon />}
                onClick={onMapNext}
                className="bg-[#008080] hover:bg-[#006666] font-bold px-4 shadow-md capitalize"
            >
                Map Next
            </Button>
          )}

          <Button 
            variant="outlined" startIcon={<ArrowBackIcon />}
            onClick={onBack}
            className="font-bold border-gray-300 text-gray-600 hover:bg-gray-50 capitalize"
          >
            Back
          </Button>
        </div>
      </div>

      <Paper elevation={0} className="flex-1 overflow-hidden border border-gray-200 rounded-xl flex flex-col">
        {loading ? (
          <div className="flex-1 flex justify-center items-center"><CircularProgress className="text-[#008080]" /></div>
        ) : (
          <TableContainer className="h-full">
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell className="bg-gray-100 font-extrabold text-gray-600 w-[200px]">PROVENANCE</TableCell>
                  {columns.map(col => (
                    <TableCell key={col} className="bg-gray-100 font-extrabold text-gray-600 uppercase text-xs tracking-wider">{col}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredData.length === 0 ? (
                   <TableRow>
                     <TableCell colSpan={columns.length + 1} align="center" className="h-32 text-gray-400 text-lg">
                       {hasCurrentSession && showCurrent 
                         ? "No new data added in this session." 
                         : "Database is empty."}
                     </TableCell>
                   </TableRow>
                ) : (
                  filteredData.map((row) => {
                    const prov = getProvenance(row);
                    const isNew = hasCurrentSession && currentSessionIds.includes(row.id);
                    return (
                      <TableRow key={row.id} hover className={isNew ? 'bg-blue-50/20' : ''}>
                        <TableCell>
                          <Chip label={prov.label} size="small" className={`font-bold rounded-md ${prov.color}`} />
                          {isNew && <span className="ml-2 text-[10px] font-bold text-blue-600 uppercase tracking-wide">New</span>}
                        </TableCell>
                        {columns.map(col => (
                          <TableCell key={col} className="text-sm text-gray-700 border-r border-gray-50">{row.final_data[col]}</TableCell>
                        ))}
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Clear Dialog */}
      <Dialog open={confirmClear} onClose={() => setConfirmClear(false)}>
        <DialogTitle className="text-red-600 font-bold">Clear Entire Database?</DialogTitle>
        <DialogContent><Typography>Cannot be undone.</Typography></DialogContent>
        <DialogActions className="p-4">
          <Button onClick={() => setConfirmClear(false)}>Cancel</Button>
          <Button onClick={handleClearHistory} variant="contained" color="error">Wipe All</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};