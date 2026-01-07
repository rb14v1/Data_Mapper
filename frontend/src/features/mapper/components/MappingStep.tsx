import React, { useEffect, useState } from 'react';
import {
  Typography, Paper, MenuItem, TextField, Radio, Tooltip, CircularProgress,
  Button, Accordion, AccordionSummary, AccordionDetails, Table,
  TableHead, TableBody, TableCell, TableRow, TableContainer
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import VisibilityIcon from '@mui/icons-material/Visibility';
import TableViewIcon from '@mui/icons-material/TableView';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import { mapperService } from '../api/mapperService';

// MiniTable Component
const MiniTable = ({ data, title, color }: any) => {
  if (!data || data.length === 0) return (
    <Paper variant="outlined" className="mb-4 p-4 border border-gray-300 bg-gray-50 h-full flex flex-col justify-center items-center">
        <Typography variant="subtitle2" style={{ color: color }} className="font-bold mb-1">{title}</Typography>
        <Typography variant="caption" className="text-gray-400 italic">No data available</Typography>
    </Paper>
  );
  const cols = Object.keys(data[0]);
  return (
    <Paper variant="outlined" className="mb-4 overflow-hidden border border-gray-300 h-full flex flex-col">
      <div style={{ backgroundColor: color }} className="text-white px-4 py-2">
        <Typography variant="subtitle2" className="font-bold">{title}</Typography>
      </div>
      <TableContainer className="max-h-[300px] w-full flex-1">
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              {cols.map(c => (
                <TableCell key={c} className="font-bold text-xs bg-gray-50 whitespace-nowrap">{c}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {data.map((row: any, i: number) => (
              <TableRow key={i} hover>
                {cols.map(c => (
                  <TableCell key={c} className="text-xs whitespace-nowrap">{row[c]}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
};

interface Props {
  session: any;
}

export const MappingStep: React.FC<Props> = ({ session }) => {
  const [sourceCols, setSourceCols] = useState<string[]>([]);
  const [targetCols, setTargetCols] = useState<string[]>([]);
  const [isLoadingCols, setIsLoadingCols] = useState(false);
  const [selectedKeyIndex, setSelectedKeyIndex] = useState<number>(0);
  
  const [showPreview, setShowPreview] = useState(false);
  const [previewData, setPreviewData] = useState<{ source: any[], target: any[], mapped: any[] }>({ 
      source: [], target: [], mapped: [] 
  });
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
        const sourceId = session.selection.selectedSourceTable.id;
        const targetId = session.selection.selectedTargetTable.id;
        const sourceName = session.selection.selectedSourceTable.table_name;
        const targetName = session.selection.selectedTargetTable.target_table_name;

        const [srcRes, tgtRes, mappedRes] = await Promise.all([
          mapperService.getPreview('source', sourceId),
          mapperService.getPreview('target', targetId),
          mapperService.getFinalData(sourceName, targetName)
        ]);

        const mappedRows = mappedRes.data.slice(0, 5).map((item: any) => item.final_data);

        setPreviewData({ 
            source: srcRes.data.rows, 
            target: tgtRes.data.rows,
            mapped: mappedRows 
        });
      } catch (e) { console.error("Preview failed", e); } 
      finally { setIsLoadingPreview(false); }
    }
    setShowPreview(!showPreview);
  };

  const handleAutoMap = async () => {
    setIsLoadingCols(true);
    try {
        const res = await mapperService.getAutoMappings({
            source_table_id: session.selection.selectedSourceTable.id,
            target_table_id: session.selection.selectedTargetTable.id,
            mappings: [] 
        });
        
        const suggestions = res.data.suggestions; 
        const newMappings = session.mapping.mappings.map((m: any) => {
            if (suggestions[m.source]) {
                return { ...m, target: suggestions[m.source] };
            }
            return m;
        });
        session.mapping.setMappings(newMappings);
    } catch(e) { console.error("Auto Map Failed", e); } 
    finally { setIsLoadingCols(false); }
  };

  const handleMappingChange = (index: number, value: any) => {
    const newMappings = [...session.mapping.mappings];
    newMappings[index] = { ...newMappings[index], target: value };
    session.mapping.setMappings(newMappings);
  };

  const handleKeyChange = (index: number) => {
    setSelectedKeyIndex(index);
    const newMappings = session.mapping.mappings.map((m: any, i: number) => ({ ...m, is_key: i === index }));
    session.mapping.setMappings(newMappings);
  };

  if (isLoadingCols) return <div className="p-8 text-center"><CircularProgress /></div>;

  return (
    <div className="max-w-7xl mx-auto mt-4">

      {/* HEADER SECTION */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <Typography variant="h6" className="text-[#008080] font-bold">Step 2: Map Columns</Typography>
          <Typography variant="caption" className="text-gray-500">
            Match source fields to target fields.
          </Typography>
        </div>
        
        <div className="flex gap-2">
            {/* Auto Map & Peek */}
            <Button 
                variant="outlined" 
                startIcon={<AutoFixHighIcon />}
                onClick={handleAutoMap}
                size="small"
                className="border-[#008080] text-[#008080]"
            >
                Auto-Map
            </Button>

            <Button
              variant="outlined"
              startIcon={showPreview ? <ExpandMoreIcon /> : <VisibilityIcon />}
              onClick={handleTogglePreview}
              size="small"
            >
              {showPreview ? 'Hide Data' : 'Peek Data'}
            </Button>
        </div>
      </div>

      {/* Preview Section */}
      <Accordion expanded={showPreview} onChange={handleTogglePreview} className="mb-8 bg-transparent shadow-none before:hidden">
        <AccordionSummary className="hidden" />
        <AccordionDetails className="p-0">
          {isLoadingPreview ? (
            <div className="flex justify-center p-8"><CircularProgress size={24} /></div>
          ) : (
            <div className="flex flex-col lg:flex-row gap-4 w-full h-[350px]">
              <div className="flex-1 min-w-0 h-full">
                <MiniTable data={previewData.source} title={`SOURCE: ${session.selection.selectedSourceTable.table_name}`} color="#607d8b" />
              </div>
              <div className="flex-1 min-w-0 h-full">
                <MiniTable data={previewData.target} title={`TARGET: ${session.selection.selectedTargetTable.target_table_name}`} color="#008080" />
              </div>
              <div className="flex-1 min-w-0 h-full">
                <MiniTable data={previewData.mapped} title={`MAPPED (Historic Data)`} color="#e65100" />
              </div>
            </div>
          )}
        </AccordionDetails>
      </Accordion>

      {/* Mapping Grid */}
      <div className="max-w-5xl mx-auto">
        {session.mapping.mappings.map((row: any, index: number) => (
            <Paper key={index} elevation={1} className={`p-4 mb-4 flex items-center gap-4 ${row.is_key ? 'border-l-4 border-[#008080]' : ''}`}>
                <Tooltip title="Is this the Unique ID (Primary Key)?">
                    <Radio checked={row.is_key || index === selectedKeyIndex} onChange={() => handleKeyChange(index)} color="primary" />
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
                    select label="Target Field"
                    value={targetCols.includes(row.target) ? row.target : ''}
                    onChange={(e) => handleMappingChange(index, e.target.value)}
                    fullWidth size="small"
                    disabled={targetCols.length === 0} className="bg-white"
                    >
                    <MenuItem value=""><em>Ignore</em></MenuItem>
                    {targetCols.map((col) => ( <MenuItem key={col} value={col}>{col}</MenuItem> ))}
                    </TextField>
                </div>
            </Paper>
        ))}
      </div>
    </div>
  );
};