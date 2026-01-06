from ninja import NinjaAPI
from typing import List
from django.shortcuts import get_object_or_404
from .models import SourceSystemDB, SourceTablesList, TargetSystem, FinalMappedTable, IntermediaryMappingRules
from .schemas import *
from .services import DataMappingService

api = NinjaAPI(title="Data Mapper API")
service = DataMappingService()

# --- Step 1: Selection Endpoints ---

@api.get("/source-systems", response=List[SourceSystemSchema])
def get_source_systems(request):
    return SourceSystemDB.objects.all()

@api.get("/source-systems/{system_id}/tables", response=List[SourceTableSchema])
def get_source_tables(request, system_id: int):
    return SourceTablesList.objects.filter(source_system_id=system_id)

@api.get("/target-systems", response=List[TargetTableSchema])
def get_target_tables(request):
    return TargetSystem.objects.all()

# --- Step 2: Columns & Mapping ---

@api.get("/table-columns/{table_type}/{id}", response=TableColumnSchema)
def get_columns(request, table_type: str, id: int):
    """
    table_type: 'source' or 'target'
    """
    table_name = ""
    if table_type == 'source':
        obj = get_object_or_404(SourceTablesList, id=id)
        table_name = obj.table_name
    else:
        obj = get_object_or_404(TargetSystem, id=id)
        table_name = obj.target_table_name
        
    cols = service.get_columns_from_db(table_name)
    return {"columns": cols}

@api.get("/table-preview/{table_type}/{id}")
def get_table_preview(request, table_type: str, id: int):
    """
    Returns the first 5 rows of a table for preview purposes.
    """
    table_name = ""
    if table_type == 'source':
        obj = get_object_or_404(SourceTablesList, id=id)
        table_name = obj.table_name
    else:
        obj = get_object_or_404(TargetSystem, id=id)
        table_name = obj.target_table_name
        
    data = service.fetch_table_data(table_name, limit=5)
    return {"rows": data}

@api.post("/save-mappings")
def save_mapping_rules(request, payload: MappingRulePayload):
    # Clear old rules for this pair
    IntermediaryMappingRules.objects.filter(
        source_table_id=payload.source_table_id,
        target_table_id=payload.target_table_id
    ).delete()
    
    # Save new rules
    for map_item in payload.mappings:
        IntermediaryMappingRules.objects.create(
            source_table_id=payload.source_table_id,
            target_table_id=payload.target_table_id,
            source_column=map_item['source'],
            target_column=map_item['target'],
            is_primary_key=map_item.get('is_key', False)
        )
    return {"message": "Mappings Saved"}

# --- Step 3: Process Logic ---

@api.post("/process-mapping/{source_id}/{target_id}")
def process_mapping(request, source_id: int, target_id: int):
    return service.process_mapping_logic(source_id, target_id)

# --- Step 4 & 5: Review & Commit ---

@api.get("/final-mapped-data", response=List[FinalMappedDataSchema])
def get_mapped_data(request, source_ref: str, target_ref: str):
    return FinalMappedTable.objects.filter(source_table_ref=source_ref, target_table_ref=target_ref)

@api.put("/resolve-conflict/{row_id}")
def resolve_conflict(request, row_id: int, payload: ResolveConflictPayload):
    row = get_object_or_404(FinalMappedTable, id=row_id)
    
    # Update logic based on decision
    if payload.decision == 'SOURCE':
        # Logic to apply source value from conflict_details to final_data
        pass 
    elif payload.decision == 'MANUAL':
        row.final_data.update(payload.manual_data)
    
    row.user_decision = payload.decision
    row.conflict_status = 'RESOLVED'
    row.save()
    return {"status": "Resolved"}

@api.post("/clear-mapped-data")
def clear_mapped_data(request, payload: ClearTablePayload):
    """
    Wipes the FinalMappedTable for the specific source/target pair.
    """
    count, _ = FinalMappedTable.objects.filter(
        source_table_ref=payload.source_table_ref,
        target_table_ref=payload.target_table_ref
    ).delete()
    return {"status": "success", "deleted_rows": count}