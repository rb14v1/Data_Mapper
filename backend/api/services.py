from django.db import connection
from .models import FinalMappedTable, SourceTablesList, TargetSystem, IntermediaryMappingRules, MappingMemory
# YOU MUST INSTALL THIS: pip install thefuzz
from thefuzz import process, fuzz 

class DataMappingService:
    
    def get_columns_from_db(self, table_name: str):
        """ Dynamically fetches column names """
        with connection.cursor() as cursor:
            cursor.execute(f"SELECT column_name FROM information_schema.columns WHERE table_name = '{table_name}'")
            rows = cursor.fetchall()
            return [row[0] for row in rows]

    def fetch_table_data(self, table_name: str, limit: int = None):
        """ Fetches data dicts """
        with connection.cursor() as cursor:
            query = f"SELECT * FROM \"{table_name}\""
            if limit: query += f" LIMIT {limit}"
            cursor.execute(query)
            columns = [col[0] for col in cursor.description]
            return [dict(zip(columns, row)) for row in cursor.fetchall()]

    def get_smart_match_value(self, value, candidates, threshold=80):
        """ 🧠 Returns best fuzzy match if above threshold, else None """
        if not value or not candidates: return None
        
        # 1. Memory Check (Exact learned match)
        memory_hit = MappingMemory.objects.filter(source_term=str(value), category='VALUE').first()
        if memory_hit and memory_hit.target_term in candidates:
            return memory_hit.target_term
            
        # 2. Fuzzy Check
        match, score = process.extractOne(str(value), candidates)
        return match if score >= threshold else None

    def generate_auto_mappings(self, source_cols, target_cols):
        """ 🧠 Auto-suggests column mappings based on name similarity """
        suggestions = {}
        for s_col in source_cols:
            # Check Memory first
            mem = MappingMemory.objects.filter(source_term=s_col, category='COLUMN').first()
            if mem and mem.target_term in target_cols:
                suggestions[s_col] = mem.target_term
                continue
                
            # Fuzzy match column names
            match, score = process.extractOne(s_col, target_cols)
            if score > 85: # High confidence for columns
                suggestions[s_col] = match
        return suggestions

    def process_mapping_logic(self, source_tbl_id: int, target_tbl_id: int):
        """
        The Core Logic: Smart Compare + Memory + Audit Log
        """
        # 1. Metadata & Rules
        source_meta = SourceTablesList.objects.get(id=source_tbl_id)
        target_meta = TargetSystem.objects.get(id=target_tbl_id)
        rules = IntermediaryMappingRules.objects.filter(source_table=source_meta, target_table=target_meta)
        
        pk_rule = rules.filter(is_primary_key=True).first()
        if not pk_rule: raise ValueError("No PK defined.")

        # 2. Audit String Construction (Col1>ColA)
        col_map_str = ", ".join([f"{r.source_column}>{r.target_column}" for r in rules])

        # 3. Fetch Data
        source_data = self.fetch_table_data(source_meta.table_name)
        target_data = self.fetch_table_data(target_meta.target_table_name)
        
        # 4. Target Indexing (PK lookup & Value Pools for fuzzy matching)
        target_map = {str(row.get(pk_rule.target_column)): row for row in target_data}
        target_val_pools = {}
        for r in rules:
            target_val_pools[r.target_column] = [str(row.get(r.target_column)) for row in target_data if row.get(r.target_column)]

        # 5. Process Rows
        for src_row in source_data:
            src_pk = str(src_row.get(pk_rule.source_column))
            
            # Check for existing FinalMappedTable row (Update if exists)
            final_entry = FinalMappedTable.objects.filter(
                source_table_ref=source_meta.table_name,
                target_table_ref=target_meta.target_table_name,
                final_data__contains={pk_rule.target_column: src_pk}
            ).first()

            if not final_entry:
                final_entry = FinalMappedTable(
                    source_system_name=source_meta.source_system.system_name,
                    source_table_ref=source_meta.table_name,
                    target_system_name="Target_DB", # Or fetch actual name
                    target_table_ref=target_meta.target_table_name,
                    col_map_log=col_map_str
                )

            tgt_row = target_map.get(src_pk)
            
            final_data_build = {}
            conflicts = {}
            data_map_logs = []
            status = "CLEAN"

            # --- CASE A: NEW ROW (Source Only) ---
            if not tgt_row:
                status = "NEW_ROW"
                for rule in rules:
                    src_val = src_row.get(rule.source_column)
                    final_data_build[rule.target_column] = src_val
                    # Optional: Could try to auto-map values here too if needed

            # --- CASE B, C, D: TARGET EXISTS ---
            else:
                for rule in rules:
                    src_val = str(src_row.get(rule.source_column))
                    tgt_val = str(tgt_row.get(rule.target_column))
                    
                    # Default proposal: Source Value
                    final_data_build[rule.target_column] = src_val

                    if src_val == tgt_val:
                        # Case D: Exact Match
                        pass
                    else:
                        # Mismatch found - Check for Partial/Smart Match
                        pool = target_val_pools.get(rule.target_column, [])
                        smart_match = self.get_smart_match_value(src_val, pool)
                        
                        if smart_match == tgt_val:
                            # Case B/C: It's a fuzzy match (e.g. 'Bangalore' vs 'bangalore')
                            # Auto-resolve to Target Value, but flag as PARTIAL
                            final_data_build[rule.target_column] = tgt_val
                            status = "PARTIAL" if status != "CONFLICT" else "CONFLICT"
                            data_map_logs.append(f"{src_val}~{tgt_val}") # Tilde for partial
                        else:
                            # Hard Conflict
                            status = "CONFLICT"
                            conflicts[rule.target_column] = {'source': src_val, 'target': tgt_val}
                            data_map_logs.append(f"{src_val}!={tgt_val}")

            # Save
            final_entry.final_data = final_data_build
            final_entry.conflict_details = conflicts
            final_entry.conflict_status = status
            final_entry.data_map_log = ", ".join(data_map_logs)
            final_entry.save()

        return {"status": "Smart Processing Complete"}