import React from 'react';
import { 
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, 
  Paper, Chip, Button 
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import HandymanIcon from '@mui/icons-material/Handyman';
import MergeTypeIcon from '@mui/icons-material/MergeType';
import ArrowRightAltIcon from '@mui/icons-material/ArrowRightAlt';
import DoneAllIcon from '@mui/icons-material/DoneAll';

interface Props {
  data: any[];
  onEdit: (row: any) => void;
}

export const ReviewGrid: React.FC<Props> = ({ data, onEdit }) => {
  const displayColumns = data.length > 0 ? Object.keys(data[0].final_data) : [];

  // --- 1. STATUS BADGE ---
  const getStatusBadge = (row: any) => {
    if (row.conflict_status === 'CONFLICT') {
        return <Chip icon={<WarningAmberIcon style={{fontSize: 16}} />} label="Conflict" size="small" className="bg-red-100 text-red-700 font-bold border border-red-200" />;
    }
    if (row.conflict_status === 'PARTIAL') {
        return <Chip icon={<AutoFixHighIcon style={{fontSize: 16}} />} label="Fuzzy Match" size="small" className="bg-orange-100 text-orange-800 font-bold border border-orange-200" />;
    }
    if (row.conflict_status === 'NEW_ROW') {
        return <Chip icon={<AddCircleOutlineIcon style={{fontSize: 16}} />} label="New Row" size="small" className="bg-blue-50 text-blue-600 font-bold border border-blue-200" />;
    }
    if (row.user_decision === 'MANUAL') {
        return <Chip icon={<HandymanIcon style={{fontSize: 16}} />} label="Manual" size="small" className="bg-gray-100 text-gray-700 font-bold border border-gray-300" />;
    }
    if (row.user_decision === 'TARGET') {
        return <Chip icon={<MergeTypeIcon style={{fontSize: 16}} />} label="Kept Target" size="small" className="bg-purple-50 text-purple-700 font-bold border border-purple-200" />;
    }
    return <Chip icon={<CheckCircleOutlineIcon style={{fontSize: 16}} />} label="Auto Match" size="small" className="bg-green-100 text-green-800 font-bold border border-green-200" />;
  };

  // --- 2. VALUE CHECK (Universal Renderer) ---
  const renderValueCheck = (row: any) => {
      // A. CONFLICTS: Detailed Breakdown
      if (row.conflict_details && Object.keys(row.conflict_details).length > 0) {
          return (
            <div className="flex flex-col gap-1 py-1">
                {Object.keys(row.conflict_details).map(key => {
                    const det = row.conflict_details[key];
                    return (
                        <div key={key} className="flex items-center text-xs bg-white border border-red-100 p-1 rounded shadow-sm">
                            <span className="font-bold text-gray-500 w-12 uppercase text-[10px] truncate mr-2" title={key}>{key}:</span>
                            <div className="flex items-center gap-1 flex-1 overflow-hidden">
                                <span className="text-teal-700 font-mono bg-teal-50 px-1 rounded text-[10px] truncate max-w-[80px]" title={det.source}>
                                    {det.source || '(Empty)'}
                                </span>
                                <ArrowRightAltIcon style={{fontSize: 14}} className="text-gray-400" />
                                <span className="text-purple-700 font-mono bg-purple-50 px-1 rounded text-[10px] truncate max-w-[80px]" title={det.target}>
                                    {det.target || '(Empty)'}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
          );
      }

      // Helper: Get first meaningful value for display
      const firstVal = Object.values(row.final_data)[0] || "No Data";
      const secondVal = Object.values(row.final_data)[1] || "";
      const displayVal = `${firstVal} ${secondVal}`.trim();

      // B. NEW ROWS: Show Source Value
      if (row.conflict_status === 'NEW_ROW') {
          return (
            <div className="flex flex-col justify-center h-full gap-1">
                <div className="flex items-center gap-1 text-xs font-bold text-blue-700">
                    <AddCircleOutlineIcon style={{fontSize: 14}} />
                    <span>New Data</span>
                </div>
                <div className="text-[11px] text-gray-500 font-mono pl-5 truncate" title={`Value: ${displayVal}`}>
                    "{displayVal}"
                </div>
            </div>
          );
      }

      // C. CLEAN / MATCHED: Show Equality Verification
      return (
        <div className="flex flex-col justify-center h-full gap-1">
            <div className="flex items-center gap-1 text-xs font-bold text-green-700">
                <DoneAllIcon style={{fontSize: 14}} />
                <span>Verified Match</span>
            </div>
            <div className="text-[10px] text-gray-400 font-mono pl-5 truncate opacity-80">
               Src "{displayVal}" == Tgt
            </div>
        </div>
      );
  };

  return (
    <TableContainer component={Paper} elevation={0} className="max-h-[60vh] border border-gray-200 rounded-lg">
      <Table stickyHeader size="small">
        <TableHead>
          <TableRow>
            <TableCell className="bg-gray-50 font-bold text-gray-700 w-[140px]">STATUS</TableCell>
            
            {/* 🔥 Universal Comparison Column */}
            <TableCell className="bg-gray-50 font-bold text-gray-700 w-[280px]">VALUE CHECK (Summary)</TableCell>
            
            {displayColumns.map(col => (
              <TableCell key={col} className="bg-gray-50 font-bold text-gray-700 uppercase text-xs tracking-wide">
                {col}
              </TableCell>
            ))}
            <TableCell align="right" className="bg-gray-50 font-bold text-gray-700 w-[100px]">ACTIONS</TableCell>
          </TableRow>
        </TableHead>
        
        <TableBody>
          {data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={displayColumns.length + 3} align="center" className="py-8 text-gray-500">
                No data in current session.
              </TableCell>
            </TableRow>
          ) : (
            data.map((row: any) => {
              const isConflict = row.conflict_status === 'CONFLICT';
              const isPartial = row.conflict_status === 'PARTIAL';

              return (
                <TableRow 
                  key={row.id} 
                  className={`hover:bg-gray-50 transition-colors ${isConflict ? 'bg-red-50 hover:bg-red-100' : isPartial ? 'bg-orange-50 hover:bg-orange-100' : ''}`}
                >
                  {/* Status */}
                  <TableCell>{getStatusBadge(row)}</TableCell>

                  {/* Universal Check (Shows Values for ALL rows) */}
                  <TableCell className="border-r border-gray-100 align-top">
                      {renderValueCheck(row)}
                  </TableCell>
                  
                  {/* Data Columns */}
                  {displayColumns.map(col => {
                    const cellHasConflict = row.conflict_details?.[col];
                    return (
                      <TableCell key={col} className={`relative ${cellHasConflict ? 'font-bold text-red-700' : 'text-gray-700'}`}>
                        {row.final_data[col]}
                        {cellHasConflict && <span className="absolute top-2 right-1 w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />}
                      </TableCell>
                    );
                  })}

                  {/* Actions */}
                  <TableCell align="right">
                    <Button 
                      startIcon={<EditIcon />} 
                      size="small" 
                      onClick={() => onEdit(row)}
                      className={`font-bold capitalize ${isConflict ? 'text-red-700' : 'text-[#008080]'}`}
                    >
                      {isConflict ? 'Resolve' : 'Edit'}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
};