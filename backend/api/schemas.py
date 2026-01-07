from ninja import Schema
from typing import List, Dict, Any, Optional

# --- Selection Schemas ---
class SourceSystemSchema(Schema):
    id: int
    system_name: str

class SourceTableSchema(Schema):
    id: int
    table_name: str

class TargetTableSchema(Schema):
    id: int
    target_table_name: str

class TableColumnSchema(Schema):
    columns: List[str]
    suggested_mappings: Optional[Dict[str, str]] = None 

# --- NEW: Preview Schema ---
class TablePreviewResponse(Schema):
    rows: List[Dict[str, Any]]

# --- Mapping Schemas ---
class MappingRulePayload(Schema):
    source_table_id: int
    target_table_id: int
    mappings: List[Dict[str, Any]]  # [{'source': 'col1', 'target': 'colA', 'is_key': True}]

# --- Conflict & Data Schemas ---
class FinalMappedDataSchema(Schema):
    id: int
    source_system_name: str
    target_system_name: str
    source_table_ref: str
    target_table_ref: str
    final_data: Dict[str, Any]
    conflict_status: str
    conflict_details: Dict[str, Any]
    user_decision: str
    col_map_log: str
    data_map_log: str
    updated_at: Any

class ResolveConflictPayload(Schema):
    decision: str       # 'SOURCE', 'TARGET', or 'MANUAL'
    column: str         
    manual_value: Optional[str] = None 
    
class ClearTablePayload(Schema):
    source_table_ref: str
    target_table_ref: str 

class TeachPayload(Schema):
    source_term: str
    target_term: str
    category: str # 'COLUMN' or 'VALUE'
    
class DeleteRowsPayload(Schema):
    row_ids: List[int]    