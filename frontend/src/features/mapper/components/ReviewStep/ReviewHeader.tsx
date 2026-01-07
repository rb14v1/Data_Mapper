import React from 'react';
import { Typography, Button, Chip } from '@mui/material';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutline';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import TableViewIcon from '@mui/icons-material/TableView';
import MapIcon from '@mui/icons-material/Map';

interface Props {
  targetName: string;
  conflictCount: number;
  hasData: boolean;
  onResolveAll: () => void;
  onClear: () => void;
  onCommit: () => void;
  onViewFinal: () => void;
  onMapNext: () => void; // ✅ New Prop
}

export const ReviewHeader: React.FC<Props> = ({ 
  targetName, conflictCount, hasData, onResolveAll, onClear, onCommit, onViewFinal, onMapNext 
}) => {
  return (
    <div className="flex justify-between items-end border-b border-gray-200 pb-4">
      
      {/* Title Section */}
      <div>
        <Typography variant="h5" className="font-bold text-gray-800">
          Review & Commit
        </Typography>
        <div className="flex items-center gap-3 mt-2">
           <Typography variant="caption" className="text-gray-500 font-bold uppercase tracking-wider">
             TARGET TABLE: <span className="text-gray-800">{targetName || 'None'}</span>
           </Typography>
           
           {conflictCount > 0 && (
             <Chip 
               label={`${conflictCount} Conflicts Pending`} 
               size="small" 
               variant="outlined" 
               className="font-bold border-orange-400 text-orange-700 bg-orange-50"
             />
           )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2">
        {/* Map Next Button */}
        <Button
            startIcon={<MapIcon />}
            variant="text"
            onClick={onMapNext}
            className="font-bold text-[#008080] hover:bg-teal-50"
        >
            Map Next
        </Button>

        <Button
            startIcon={<TableViewIcon />}
            variant="outlined"
            onClick={onViewFinal}
            className="font-bold border-gray-300 text-gray-600 hover:bg-gray-50"
        >
            Full Table
        </Button>

        {conflictCount > 0 && (
          <Button 
            variant="contained" 
            color="warning" 
            startIcon={<PlayCircleOutlineIcon />}
            onClick={onResolveAll}
            className="font-bold animate-pulse shadow-md bg-orange-500 hover:bg-orange-600"
          >
            Resolve All
          </Button>
        )}

        <Button 
          startIcon={<DeleteSweepIcon />} 
          variant="outlined" 
          onClick={onClear}
          disabled={!hasData}
          className="font-bold border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300"
        >
          Clear
        </Button>

        <Button 
          startIcon={<CloudUploadIcon />} 
          variant="contained" 
          onClick={onCommit}
          disabled={!hasData}
          className="bg-[#008080] hover:bg-[#006666] font-bold shadow-sm px-6"
        >
          Commit
        </Button>
      </div>
    </div>
  );
};