// --- 1. SELECTION TYPES ---
export interface SourceSystem {
  id: number;
  system_name: string;
}

export interface SourceTable {
  id: number;
  source_system_id: number;
  table_name: string;
}

export interface TargetTable {
  id: number;
  target_table_name: string;
}

// --- 2. MAPPING TYPES ---
export interface MappingItem {
  source: string;       
  target: string;       
  is_key: boolean;      
}

export interface MappingPayload {
  source_table_id: number;
  target_table_id: number;
  mappings: MappingItem[];
}

// --- 3. DATA & CONFLICT TYPES ---
export interface ConflictDetails {
  [key: string]: {
    source: any;
    target: any;
  };
}

export interface FinalMappedData {
  id: number;
  source_table_ref: string;
  target_table_ref: string;
  final_data: { [key: string]: any };
  conflict_status: 'CLEAN' | 'NEW_ROW' | 'CONFLICT' | 'PARTIAL' | 'RESOLVED';
  conflict_details: ConflictDetails;
  user_decision: 'PENDING' | 'SOURCE' | 'TARGET' | 'MANUAL' | 'RESOLVED';
  col_map_log?: string;
  data_map_log?: string;
}

// --- 4. PAYLOADS ---
export interface ConflictResolutionPayload {
  decision: 'SOURCE' | 'TARGET' | 'MANUAL';
  column: string; 
  manual_value?: string | null;
}

export interface TeachPayload {
  source_term: string;
  target_term: string;
  category: 'COLUMN' | 'VALUE';
}