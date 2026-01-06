import React, { useEffect, useState } from 'react';
import {
  Typography, Paper, MenuItem, TextField, Radio, Tooltip, CircularProgress,
  Button, Accordion, AccordionSummary, AccordionDetails, Table,
  TableHead, TableBody, TableCell, TableRow, TableContainer
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import VisibilityIcon from '@mui/icons-material/Visibility';
import TableViewIcon from '@mui/icons-material/TableView';
import { mapperService } from '../api/mapperService';

interface Props {
  session: any;
}

export const MappingStep: React.FC<Props> = ({ session }) => {
  const [sourceCols, setSourceCols] = useState<string[]>([]);
  const [targetCols, setTargetCols] = useState<string[]>([]);
  const [isLoadingCols, setIsLoadingCols] = useState(false);
  const [selectedKeyIndex, setSelectedKeyIndex] = useState<number>(0);
  const [showPreview, setShowPreview] = useState(false);
  const [previewData, setPreviewData] = useState<{ source: any[], target: any[] }>({ source: [], target: [] });
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  useEffect(() => {
    if (session.mapping.mappings.length > 0) {
      fetchColumnsOnly();
      return;
    }
    const initData = async () => {
      setIsLoadingCols(true);
      try {
        const [srcRes, tgtRes] = await Promise.all([
          mapperService.getColumns('source', session.selection.selectedSourceTable.id),
          mapperService.getColumns('target', session.selection.selectedTargetTable.id)
        ]);
        setSourceCols(srcRes.data.columns);
        setTargetCols(tgtRes.data.columns);

        const initialMappings = srcRes.data.columns.map((col: string, index: number) => ({
          source: col,
          target: '',
          is_key: index === 0
        }));
        session.mapping.setMappings(initialMappings);
        setSelectedKeyIndex(0);
      } catch (error) { console.error(error); }
      finally { setIsLoadingCols(false); }
    };
    initData();
  }, []);

  const fetchColumnsOnly = async () => {
    try {
      const [srcRes, tgtRes] = await Promise.all([
        mapperService.getColumns('source', session.selection.selectedSourceTable.id),
        mapperService.getColumns('target', session.selection.selectedTargetTable.id)
      ]);
      setSourceCols(srcRes.data.columns);
      setTargetCols(tgtRes.data.columns);
      const existingKeyIndex = session.mapping.mappings.findIndex((m: any) => m.is_key);
      if (existingKeyIndex !== -1) setSelectedKeyIndex(existingKeyIndex);
    } catch (e) { console.error(e); }
  };

  const handleTogglePreview = async () => {
    if (!showPreview && previewData.source.length === 0) {
      setIsLoadingPreview(true);
      try {
        const [srcData, tgtData] = await Promise.all([
          mapperService.getPreview('source', session.selection.selectedSourceTable.id),
          mapperService.getPreview('target', session.selection.selectedTargetTable.id)
        ]);
        setPreviewData({ source: srcData.data.rows, target: tgtData.data.rows });
      } catch (e) { console.error("Preview failed", e); }
      finally { setIsLoadingPreview(false); }
    }
    setShowPreview(!showPreview);
  };

  const handleMappingChange = (index: number, value: any) => {
    const newMappings = [...session.mapping.mappings];
    newMappings[index] = { ...newMappings[index], target: value };
    session.mapping.setMappings(newMappings);
  };

  const handleKeyChange = (index: number) => {
    setSelectedKeyIndex(index);
    const newMappings = session.mapping.mappings.map((m: any, i: number) => ({
      ...m,
      is_key: i === index
    }));
    session.mapping.setMappings(newMappings);
  };

  if (isLoadingCols) return <div className="p-8 text-center"><CircularProgress /></div>;

  const MiniTable = ({ data, title, color }: any) => {
    if (!data || data.length === 0) return <Typography variant="caption">No Data</Typography>;
    const cols = Object.keys(data[0]);

    return (
      <Paper variant="outlined" className="mb-4 overflow-hidden border border-gray-300">
        {/* Title Header - Stays fixed outside the scrollable area */}
        <div style={{ backgroundColor: color }} className="text-white px-4 py-2">
          <Typography variant="subtitle2" className="font-bold">{title}</Typography>
        </div>

        {/* Table Container - Handles Scrolling */}
        <TableContainer className="max-h-[300px] w-full">
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                {cols.map(c => (
                  <TableCell key={c} className="font-bold text-xs bg-gray-50 whitespace-nowrap">
                    {c}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {data.map((row: any, i: number) => (
                <TableRow key={i} hover>
                  {cols.map(c => (
                    <TableCell key={c} className="text-xs whitespace-nowrap">
                      {row[c]}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    );
  };

  return (
    <div className="max-w-5xl mx-auto mt-4">

      {/* HEADER SECTION (Unchanged) */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <Typography variant="h6" className="text-[#008080] font-bold">Step 2: Map Columns</Typography>
          <Typography variant="caption" className="text-gray-500">
            Match source fields to target fields. Select the <strong>Primary Key</strong> using the radio button.
          </Typography>
        </div>
        <Button
          variant="outlined"
          startIcon={showPreview ? <ExpandMoreIcon /> : <VisibilityIcon />}
          onClick={handleTogglePreview}
          size="small"
        >
          {showPreview ? 'Hide Data Preview' : 'Peek Data'}
        </Button>
      </div>

      {/* 2. UPDATED: Added min-w-0 to prevent flex overflow */}
      <Accordion expanded={showPreview} onChange={handleTogglePreview} className="mb-8 bg-transparent shadow-none before:hidden">
        <AccordionSummary className="hidden" />
        <AccordionDetails className="p-0">
          {isLoadingPreview ? (
            <div className="flex justify-center p-8"><CircularProgress size={24} /></div>
          ) : (
            <div className="flex flex-col md:flex-row gap-4 w-full">
              {/* min-w-0 forces the container to shrink to fit the grid, triggering internal scroll */}
              <div className="flex-1 min-w-0">
                <MiniTable data={previewData.source} title={`SOURCE: ${session.selection.selectedSourceTable.table_name}`} color="#607d8b" />
              </div>
              <div className="flex-1 min-w-0">
                <MiniTable data={previewData.target} title={`TARGET: ${session.selection.selectedTargetTable.target_table_name}`} color="#008080" />
              </div>
            </div>
          )}
        </AccordionDetails>
      </Accordion>

      {/* ... MAPPING GRID REMAINS UNTOUCHED ... */}
      {session.mapping.mappings.map((row: any, index: number) => (
        // ... (existing mapping code)
        <Paper
          key={index}
          elevation={1}
          className={`p-4 mb-4 flex items-center gap-4 ${row.is_key ? 'border-l-4 border-[#008080]' : ''}`}
        >
          {/* ... existing content ... */}
          <Tooltip title="Is this the Unique ID (Primary Key)?">
            <Radio
              checked={row.is_key || index === selectedKeyIndex}
              onChange={() => handleKeyChange(index)}
              color="primary"
            />
          </Tooltip>

          <div className="flex-1 min-w-[150px]">
            <Typography variant="caption" className="text-gray-500 block mb-1">SOURCE COLUMN</Typography>
            <div className="flex items-center gap-2">
              <TableViewIcon fontSize="small" color="action" />
              <Typography variant="subtitle1" className="font-bold">{row.source}</Typography>
            </div>
          </div>

          <div className="px-4 text-gray-400">➝</div>

          <div className="flex-1 min-w-[150px]">
            <TextField
              select
              label="Target Field"
              value={targetCols.includes(row.target) ? row.target : ''}
              onChange={(e) => handleMappingChange(index, e.target.value)}
              fullWidth
              size="small"
              disabled={targetCols.length === 0}
              className="bg-white"
            >
              <MenuItem value=""><em>Ignore</em></MenuItem>
              {targetCols.map((col) => (
                <MenuItem key={col} value={col}>{col}</MenuItem>
              ))}
            </TextField>
          </div>
        </Paper>
      ))}
    </div>
  );
};