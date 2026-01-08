from django.db import connection
from .models import FinalMappedTable, SourceTablesList, TargetSystem, IntermediaryMappingRules, MappingMemory
from thefuzz import process 

class DataMappingService:
    
    def get_columns_from_db(self, table_name: str):
        with connection.cursor() as cursor:
            cursor.execute(f"SELECT column_name FROM information_schema.columns WHERE table_name = '{table_name}'")
            rows = cursor.fetchall()
            return [row[0] for row in rows]

    def fetch_table_data(self, table_name: str, limit: int = None):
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
        suggestions = {}
        for s_col in source_cols:
            match, score = process.extractOne(s_col, target_cols)
            if score > 85: 
                suggestions[s_col] = match
        return suggestions

    def process_mapping_logic(self, source_tbl_id: int, target_tbl_id: int):
        """
        🔺 TRIANGLE LOGIC UPGRADE: 
        Source vs. History (Staging) vs. Target (Legacy)
        """
        # 1. Metadata & Rules
        source_meta = SourceTablesList.objects.get(id=source_tbl_id)
        target_meta = TargetSystem.objects.get(id=target_tbl_id)
        rules = IntermediaryMappingRules.objects.filter(source_table=source_meta, target_table=target_meta)
        
        pk_rule = rules.filter(is_primary_key=True).first()
        if not pk_rule: raise ValueError("No PK defined.")

        col_map_str = ", ".join([f"{r.source_column}>{r.target_column}" for r in rules])

        # 2. Fetch Data
        source_data = self.fetch_table_data(source_meta.table_name)
        target_data = self.fetch_table_data(target_meta.target_table_name)
        
        # 3. Indexing for Speed
        # Target DB Map (Legacy Data)
        target_map = {str(row.get(pk_rule.target_column)): row for row in target_data}
        
        # Staging DB Map (Our "History" / Truth)
        # We fetch existing rows to perform the "Triangle Check"
        staging_rows = FinalMappedTable.objects.filter(
            source_table_ref=source_meta.table_name,
            target_table_ref=target_meta.target_table_name
        )
        staging_map = {}
        for row in staging_rows:
            # Assume PK is stored in final_data under the target column name
            pk_val = str(row.final_data.get(pk_rule.target_column))
            staging_map[pk_val] = row

        # Value Pools for Fuzzy Matching
        target_val_pools = {}
        for r in rules:
            target_val_pools[r.target_column] = [str(row.get(r.target_column)) for row in target_data if row.get(r.target_column)]

        # 4. Process Every Source Row
        for src_row in source_data:
            src_pk = str(src_row.get(pk_rule.source_column))
            
            # Determine if this is a "Historic" row (exists in Staging)
            history_entry = staging_map.get(src_pk)
            
            # If it exists, we update it. If not, we create a new container.
            final_entry = history_entry or FinalMappedTable(
                source_system_name=source_meta.source_system.system_name,
                source_table_ref=source_meta.table_name,
                target_system_name="Target_DB", 
                target_table_ref=target_meta.target_table_name,
                col_map_log=col_map_str
            )

            tgt_row = target_map.get(src_pk)
            
            final_data_build = {}
            conflicts = {}
            data_map_logs = []
            status = "CLEAN"
            
            # === TRIANGLE LOGIC START ===

            if history_entry:
                # 🟢 PATH A: HISTORY EXISTS
                # Logic: Compare Source vs. History (Staging). Ignore Legacy Target.
                # If Source matches History => No Change (Clean).
                # If Source differs => Conflict (User changed source data again).
                
                for rule in rules:
                    src_val = str(src_row.get(rule.source_column))
                    # What did we decide last time?
                    approved_val = str(history_entry.final_data.get(rule.target_column, ''))
                    
                    final_data_build[rule.target_column] = src_val 

                    if src_val == approved_val:
                        pass # All good, data is consistent with last approval
                    else:
                        # DRIFT DETECTED! Source changed since last approval.
                        status = "CONFLICT"
                        conflicts[rule.target_column] = {
                            'source': src_val, 
                            'target': approved_val # We show "Previous Approved" as the target to beat
                        }
                        data_map_logs.append(f"Changed:{src_val}!={approved_val}")

            elif not tgt_row:
                # 🔵 PATH B: NEW ROW (No History, No Target)
                status = "NEW_ROW"
                for rule in rules:
                    src_val = src_row.get(rule.source_column)
                    final_data_build[rule.target_column] = src_val

            else:
                # 🟠 PATH C: LEGACY COMPARISON (No History, But Target Exists)
                # Logic: This is the first time we are mapping this row. Compare Source vs Target.
                
                for rule in rules:
                    src_val = str(src_row.get(rule.source_column))
                    tgt_val = str(tgt_row.get(rule.target_column))
                    
                    final_data_build[rule.target_column] = src_val 

                    if src_val == tgt_val:
                        pass # Match
                    else:
                        # Conflict! Check the BRAIN 🧠
                        pool = target_val_pools.get(rule.target_column, [])
                        smart_match = self.get_smart_match_value(src_val, pool)
                        
                        if smart_match == tgt_val:
                            # Fuzzy/Smart Match Auto-Resolved
                            final_data_build[rule.target_column] = tgt_val
                            status = "PARTIAL" if status != "CONFLICT" else "CONFLICT"
                            data_map_logs.append(f"{src_val}~{tgt_val}")
                        else:
                            # Hard Conflict
                            status = "CONFLICT"
                            conflicts[rule.target_column] = {'source': src_val, 'target': tgt_val}
                            data_map_logs.append(f"{src_val}!={tgt_val}")

            # === TRIANGLE LOGIC END ===

            # Save results
            final_entry.final_data = final_data_build
            final_entry.conflict_details = conflicts
            final_entry.conflict_status = status
            final_entry.data_map_log = ", ".join(data_map_logs)
            final_entry.save()

        return {"status": "Smart Triangle Processing Complete"}