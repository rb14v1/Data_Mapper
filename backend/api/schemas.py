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

# --- Mapping Schemas ---
class MappingRulePayload(Schema):
    source_table_id: int
    target_table_id: int
    mappings: List[Dict[str, Any]]  # [{'source': 'col1', 'target': 'colA', 'is_key': True}]

# --- Conflict & Data Schemas ---
class FinalMappedDataSchema(Schema):
    id: int
    final_data: Dict[str, Any]
    conflict_status: str
    conflict_details: Dict[str, Any]
    user_decision: str

class ResolveConflictPayload(Schema):
    decision: str  # SOURCE, TARGET, MANUAL
    manual_data: Optional[Dict[str, Any]] = None
    
class ClearTablePayload(Schema):
    source_table_ref: str
    target_table_ref: str    