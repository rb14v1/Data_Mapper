import React from 'react';
import { 
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, 
  Paper, Chip, Typography, Button 
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

interface Props {
  data: any[];
  onEdit: (row: any) => void;
}

export const ReviewGrid: React.FC<Props> = ({ data, onEdit }) => {
  
  // Get column headers dynamically from the first row of data
  const displayColumns = data.length > 0 
    ? Object.keys(data[0].final_data) 
    : [];

  return (
    <TableContainer component={Paper} elevation={0} sx={{ maxHeight: '65vh', border: '1px solid #e0e0e0', borderRadius: 2 }}>
      <Table stickyHeader size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 700, bgcolor: '#f8f9fa', color: '#444' }}>STATUS</TableCell>
            {displayColumns.map(col => (
              <TableCell key={col} sx={{ fontWeight: 700, bgcolor: '#f8f9fa', color: '#444', textTransform: 'uppercase', fontSize: '0.75rem' }}>
                {col}
              </TableCell>
            ))}
            <TableCell align="right" sx={{ fontWeight: 700, bgcolor: '#f8f9fa', color: '#444' }}>ACTIONS</TableCell>
          </TableRow>
        </TableHead>
        
        <TableBody>
          {data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={displayColumns.length + 2} align="center" sx={{ py: 8 }}>
                <Typography color="textSecondary" variant="body1">
                  No mapped data available. Please complete Step 2.
                </Typography>
              </TableCell>
            </TableRow>
          ) : (
            data.map((row: any) => {
              const isConflict = row.conflict_status === 'CONFLICT';
              const isNew = row.conflict_status === 'NEW_ROW';
              
              return (
                <TableRow 
                  key={row.id} 
                  sx={{ 
                    bgcolor: isConflict ? '#fff5f5' : 'inherit', // Light red for conflict rows
                    '&:hover': { bgcolor: isConflict ? '#ffebee' : '#f5f5f5' },
                    transition: 'background-color 0.2s'
                  }}
                >
                  {/* Status Column */}
                  <TableCell>
                    {isConflict ? (
                       <Chip 
                         icon={<WarningAmberIcon style={{ fontSize: 16 }} />} 
                         label="Action Req" 
                         size="small" 
                         sx={{ bgcolor: '#ffebee', color: '#d32f2f', border: '1px solid #ffcdd2', fontWeight: 600 }} 
                       />
                    ) : isNew ? (
                       <Chip label="New Record" size="small" sx={{ bgcolor: '#e3f2fd', color: '#1976d2', fontWeight: 600 }} />
                    ) : row.conflict_status === 'RESOLVED' ? (
                       <Chip label="Resolved" size="small" sx={{ bgcolor: '#e8f5e9', color: '#2e7d32', fontWeight: 600 }} />
                    ) : (
                       <Chip icon={<CheckCircleIcon style={{ fontSize: 16 }} />} label="Mapped" size="small" sx={{ bgcolor: '#e0f2f1', color: '#00695c', fontWeight: 600 }} />
                    )}
                  </TableCell>
                  
                  {/* Dynamic Data Columns */}
                  {displayColumns.map(col => {
                    // Check if THIS specific cell caused the conflict
                    const cellHasConflict = row.conflict_details?.[col];
                    
                    return (
                      <TableCell key={col} sx={{ 
                        // Highlight text in RED if it's the conflicting value
                        color: cellHasConflict ? '#d32f2f' : 'inherit', 
                        fontWeight: cellHasConflict ? 700 : 400,
                        fontSize: '0.875rem'
                      }}>
                        {row.final_data[col]}
                      </TableCell>
                    );
                  })}

                  {/* Actions Column */}
                  <TableCell align="right">
                    <Button 
                      startIcon={<EditIcon />} 
                      size="small" 
                      onClick={() => onEdit(row)}
                      sx={{ 
                        textTransform: 'none', 
                        fontWeight: 600, 
                        color: isConflict ? '#d32f2f' : '#008080' 
                      }}
                    >
                      Edit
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