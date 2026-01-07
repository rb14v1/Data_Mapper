import api from '../../../services/api';
import type { MappingPayload, ConflictResolutionPayload, TeachPayload } from '../types/index';

export const mapperService = {
    // Step 1: Fetch Metadata
    getSourceSystems: () => api.get('/source-systems'),
    getSourceTables: (sysId: number) => api.get(`/source-systems/${sysId}/tables`),
    getTargetTables: () => api.get('/target-systems'),

    // Step 2: Get Columns
    getColumns: (type: 'source' | 'target', id: number) =>
        api.get(`/table-columns/${type}/${id}`),

    getAutoMappings: (payload: MappingPayload) => 
        api.post('/auto-map-columns', payload),

    // Step 3: Save Rules & Process
    getPreview: (type: 'source' | 'target', id: number) =>
        api.get(`/table-preview/${type}/${id}`),
    
    saveMappings: (payload: MappingPayload) => api.post('/save-mappings', payload),
    
    processMapping: (srcId: number, tgtId: number) =>
        api.post(`/process-mapping/${srcId}/${tgtId}`),
    
    // Step 4: Data & Resolve
    getFinalData: (srcRef: string, tgtRef: string) =>
        api.get(`/final-mapped-data?source_ref=${srcRef}&target_ref=${tgtRef}`),

    resolveConflict: (rowId: number, payload: ConflictResolutionPayload) =>
        api.put(`/resolve-conflict/${rowId}`, payload),

    teachMapper: (payload: TeachPayload) => api.post('/teach-mapper', payload),

    // 🗑️ Clearing Data
    deleteRows: (rowIds: number[]) => 
        api.post('/delete-rows', { row_ids: rowIds }),

    clearTable: (srcRef: string, tgtRef: string) =>
        api.post('/clear-mapped-data', {
            source_table_ref: srcRef,
            target_table_ref: tgtRef
        })
};