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
  source: string;       // Source Column Name (e.g., "cust_id")
  target: string;       // Target Column Name (e.g., "contact_id")
  is_key: boolean;      // Is this the Primary Key for joining?
}

export interface MappingPayload {
  source_table_id: number;
  target_table_id: number;
  mappings: MappingItem[];
}

// --- 3. DATA & CONFLICT TYPES ---

export interface ConflictDetails {
  // Key is the column name (e.g., "location")
  // Value is the object { source: "LA", target: "Chicago" }
  [key: string]: {
    source: any;
    target: any;
  };
}

export interface FinalMappedData {
  id: number;
  source_table_ref: string;
  target_table_ref: string;
  
  // The actual merged data row
  final_data: { [key: string]: any };
  
  // Conflict Metadata
  conflict_status: 'CLEAN' | 'NEW_ROW' | 'CONFLICT' | 'RESOLVED';
  conflict_details: ConflictDetails;
  user_decision: 'PENDING' | 'SOURCE' | 'TARGET' | 'MANUAL';
}

// --- 4. RESOLUTION PAYLOAD ---

export interface ConflictResolutionPayload {
  decision: 'SOURCE' | 'TARGET' | 'MANUAL';
  
  // Only sent if decision is MANUAL
  manual_data?: { [key: string]: any } | null;
}