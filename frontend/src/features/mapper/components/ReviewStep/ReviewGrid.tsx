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

interface Props {
  data: any[];
  onEdit: (row: any) => void;
}

export const ReviewGrid: React.FC<Props> = ({ data, onEdit }) => {
  const displayColumns = data.length > 0 ? Object.keys(data[0].final_data) : [];

  // Merged Logic: Status + Provenance in one Badge
  const getStatusBadge = (row: any) => {
    if (row.conflict_status === 'CONFLICT') {
        return <Chip icon={<WarningAmberIcon style={{fontSize: 16}} />} label="Conflict" size="small" className="bg-red-100 text-red-700 font-bold border border-red-200" />;
    }
    if (row.conflict_status === 'PARTIAL') {
        return <Chip icon={<AutoFixHighIcon style={{fontSize: 16}} />} label="Fuzzy Match" size="small" className="bg-orange-100 text-orange-800 font-bold border border-orange-200" />;
    }
    if (row.conflict_status === 'NEW_ROW') {
        return <Chip icon={<AddCircleOutlineIcon style={{fontSize: 16}} />} label={`New (${row.source_table_ref})`} size="small" className="bg-blue-100 text-blue-800 font-bold border border-blue-200" />;
    }
    if (row.user_decision === 'MANUAL') {
        return <Chip label="Manual Entry" size="small" className="bg-gray-200 text-gray-800 font-bold" />;
    }
    if (row.user_decision === 'TARGET') {
        return <Chip label={`Target (${row.target_table_ref})`} size="small" className="bg-purple-100 text-purple-800 font-bold border border-purple-200" />;
    }
    // Default Clean or Source
    return <Chip icon={<CheckCircleOutlineIcon style={{fontSize: 16}} />} label="Auto Mapped" size="small" className="bg-green-100 text-green-800 font-bold border border-green-200" />;
  };

  return (
    <TableContainer component={Paper} elevation={0} className="max-h-[60vh] border border-gray-200 rounded-lg">
      <Table stickyHeader size="small">
        <TableHead>
          <TableRow>
            {/* Merged Column */}
            <TableCell className="bg-gray-50 font-bold text-gray-700 w-[180px]">STATUS / SOURCE</TableCell>
            {displayColumns.map(col => (
              <TableCell key={col} className="bg-gray-50 font-bold text-gray-700 uppercase text-xs tracking-wide">
                {col}
              </TableCell>
            ))}
            <TableCell align="right" className="bg-gray-50 font-bold text-gray-700">ACTIONS</TableCell>
          </TableRow>
        </TableHead>
        
        <TableBody>
          {data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={displayColumns.length + 2} align="center" className="py-8 text-gray-500">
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
                  <TableCell>
                    {getStatusBadge(row)}
                  </TableCell>
                  
                  {displayColumns.map(col => {
                    const cellHasConflict = row.conflict_details?.[col];
                    return (
                      <TableCell key={col} className={`relative ${cellHasConflict ? 'text-red-700 font-bold bg-red-50/50' : 'text-gray-700'}`}>
                        {row.final_data[col]}
                        {cellHasConflict && <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full animate-pulse" />}
                      </TableCell>
                    );
                  })}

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