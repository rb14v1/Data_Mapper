from ninja import NinjaAPI
from typing import List
from django.shortcuts import get_object_or_404
from .models import SourceSystemDB, SourceTablesList, TargetSystem, FinalMappedTable, IntermediaryMappingRules, MappingMemory
from .schemas import *
from .services import DataMappingService

api = NinjaAPI(title="Data Mapper API")
service = DataMappingService()

# --- Step 1: Selection ---
@api.get("/source-systems", response=List[SourceSystemSchema])
def get_source_systems(request):
    return SourceSystemDB.objects.all()

@api.get("/source-systems/{system_id}/tables", response=List[SourceTableSchema])
def get_source_tables(request, system_id: int):
    return SourceTablesList.objects.filter(source_system_id=system_id)

@api.get("/target-systems", response=List[TargetTableSchema])
def get_target_tables(request):
    return TargetSystem.objects.all()

# --- Step 2: Columns & Auto-Mapping ---
@api.get("/table-columns/{table_type}/{id}", response=TableColumnSchema)
def get_columns(request, table_type: str, id: int):
    """ Returns columns """
    table_name = ""
    if table_type == 'source':
        obj = get_object_or_404(SourceTablesList, id=id)
        table_name = obj.table_name
    else:
        obj = get_object_or_404(TargetSystem, id=id)
        table_name = obj.target_table_name
        
    cols = service.get_columns_from_db(table_name)
    return {"columns": cols}

@api.get("/table-preview/{table_type}/{id}", response=TablePreviewResponse)
def get_table_preview(request, table_type: str, id: int):
    """ Returns first 5 rows for 'Peek Data' """
    table_name = ""
    if table_type == 'source':
        obj = get_object_or_404(SourceTablesList, id=id)
        table_name = obj.table_name
    else:
        obj = get_object_or_404(TargetSystem, id=id)
        table_name = obj.target_table_name
    
    rows = service.fetch_table_data(table_name, limit=5)
    return {"rows": rows}

@api.post("/auto-map-columns")
def get_auto_mappings(request, payload: MappingRulePayload):
    src_obj = get_object_or_404(SourceTablesList, id=payload.source_table_id)
    tgt_obj = get_object_or_404(TargetSystem, id=payload.target_table_id)
    src_cols = service.get_columns_from_db(src_obj.table_name)
    tgt_cols = service.get_columns_from_db(tgt_obj.target_table_name)
    suggestions = service.generate_auto_mappings(src_cols, tgt_cols)
    return {"suggestions": suggestions}

@api.post("/save-mappings")
def save_mapping_rules(request, payload: MappingRulePayload):
    IntermediaryMappingRules.objects.filter(
        source_table_id=payload.source_table_id,
        target_table_id=payload.target_table_id
    ).delete()
    
    for map_item in payload.mappings:
        IntermediaryMappingRules.objects.create(
            source_table_id=payload.source_table_id,
            target_table_id=payload.target_table_id,
            source_column=map_item['source'],
            target_column=map_item['target'],
            is_primary_key=map_item.get('is_key', False)
        )
    return {"message": "Mappings Saved"}

# --- Step 3: Process ---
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
    
    # 1. Validation
    if payload.column not in row.conflict_details and payload.decision != 'MANUAL':
        # Allow pass if it's a bulk resolve or special case
        pass 

    # 2. Get Value
    final_val = ""
    if payload.decision == 'SOURCE':
        # Safe access in case key missing
        final_val = row.conflict_details.get(payload.column, {}).get('source', '')
    elif payload.decision == 'TARGET':
        final_val = row.conflict_details.get(payload.column, {}).get('target', '')
    elif payload.decision == 'MANUAL':
        final_val = payload.manual_value

    # 3. Update Data
    row.final_data[payload.column] = final_val
    
    # 4. Remove from Conflict List
    if payload.column in row.conflict_details:
        del row.conflict_details[payload.column]

    # 5. Update Status
    if not row.conflict_details:
        row.conflict_status = 'RESOLVED'
        row.user_decision = 'RESOLVED' 
    else:
        row.conflict_status = 'CONFLICT'

    row.save()
    
    return {
        "status": "Field Updated", 
        "row_status": row.conflict_status, 
        "remaining_conflicts": list(row.conflict_details.keys())
    }

@api.post("/teach-mapper")
def teach_mapper(request, payload: TeachPayload):
    MappingMemory.objects.create(
        source_term=payload.source_term,
        target_term=payload.target_term,
        category=payload.category
    )
    return {"status": "Learned"}

@api.post("/delete-rows")
def delete_rows(request, payload: DeleteRowsPayload):
    """ 
    🧹 Clears specific rows (Used for 'Clear Current Session').
    Does not wipe history unless those IDs are historic.
    """
    count, _ = FinalMappedTable.objects.filter(id__in=payload.row_ids).delete()
    return {"status": "success", "deleted_count": count}

@api.post("/clear-mapped-data")
def clear_mapped_data(request, payload: ClearTablePayload):
    """ Clears current session data (specific table pair) """
    count, _ = FinalMappedTable.objects.filter(
        source_table_ref=payload.source_table_ref,
        target_table_ref=payload.target_table_ref
    ).delete()
    return {"status": "success", "deleted_rows": count}

@api.post("/nuke-all-data")
def nuke_all_data(request):
    """ ☢️ Clears EVERYTHING (History + Current) """
    count, _ = FinalMappedTable.objects.all().delete()
    return {"status": "success", "deleted_rows": count}