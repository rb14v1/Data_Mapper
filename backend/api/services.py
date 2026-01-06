from django.db import connection
from .models import FinalMappedTable, SourceTablesList, TargetSystem, IntermediaryMappingRules

class DataMappingService:
    
    def get_columns_from_db(self, table_name: str):
        """
        Dynamically fetches column names from a physical table.
        """
        with connection.cursor() as cursor:
            # Postgres specific query to get column names
            cursor.execute(f"SELECT column_name FROM information_schema.columns WHERE table_name = '{table_name}'")
            rows = cursor.fetchall()
            return [row[0] for row in rows]

    def fetch_table_data(self, table_name: str, limit: int = None):
        """
        Fetches data from a dynamic table. Optional limit for previews.
        """
        with connection.cursor() as cursor:
            query = f"SELECT * FROM \"{table_name}\""
            if limit:
                query += f" LIMIT {limit}"
            
            cursor.execute(query)
            columns = [col[0] for col in cursor.description]
            return [dict(zip(columns, row)) for row in cursor.fetchall()]
        
    def process_mapping_logic(self, source_tbl_id: int, target_tbl_id: int):
        """
        The Core Logic: Compares Source vs Target based on rules.
        """
        # 1. Get Metadata
        source_meta = SourceTablesList.objects.get(id=source_tbl_id)
        target_meta = TargetSystem.objects.get(id=target_tbl_id)
        rules = IntermediaryMappingRules.objects.filter(source_table=source_meta, target_table=target_meta)

        # 2. Identify Primary Key (Join Key)
        pk_rule = rules.filter(is_primary_key=True).first()
        if not pk_rule:
            raise ValueError("No Primary Key defined in mapping rules.")

        # 3. Fetch Actual Data
        source_data = self.fetch_table_data(source_meta.table_name)
        target_data = self.fetch_table_data(target_meta.target_table_name)

        # 4. Index Target Data by PK for fast lookup
        target_map = {str(row.get(pk_rule.target_column)): row for row in target_data}

        # 5. Clear old staging data for this session (optional, depending on flow)
        FinalMappedTable.objects.filter(source_table_ref=source_meta.table_name, target_table_ref=target_meta.target_table_name).delete()

        # 6. Compare Logic
        for src_row in source_data:
            src_pk_val = str(src_row.get(pk_rule.source_column))
            
            tgt_row = target_map.get(src_pk_val)
            
            final_entry = FinalMappedTable(
                source_table_ref=source_meta.table_name,
                target_table_ref=target_meta.target_table_name,
                final_data={},
                conflict_details={}
            )

            # CASE 1: NEW ROW (Exists in Source, not in Target)
            if not tgt_row:
                final_entry.conflict_status = 'NEW_ROW'
                # Map source columns to target structure using rules
                mapped_data = {}
                for rule in rules:
                    mapped_data[rule.target_column] = src_row.get(rule.source_column)
                final_entry.final_data = mapped_data
                final_entry.save()
                continue

            # CASE 2: CONFLICT CHECK
            conflict_found = False
            temp_final_data = {}
            temp_conflicts = {}

            for rule in rules:
                src_val = src_row.get(rule.source_column)
                tgt_val = tgt_row.get(rule.target_column)
                
                # Check for mismatch
                if str(src_val) != str(tgt_val):
                    conflict_found = True
                    temp_conflicts[rule.target_column] = {
                        'source': src_val,
                        'target': tgt_val
                    }
                    temp_final_data[rule.target_column] = src_val # Default to source? Or keep empty?
                else:
                    temp_final_data[rule.target_column] = src_val

            final_entry.final_data = temp_final_data
            final_entry.conflict_details = temp_conflicts
            
            if conflict_found:
                final_entry.conflict_status = 'CONFLICT'
            else:
                final_entry.conflict_status = 'CLEAN'
            
            final_entry.save()

        return {"status": "Processing Complete"}

    def commit_to_gold_standard(self, source_tbl_name, target_tbl_name):
        """
        Step 5: Updates the actual Target Table in DB with finalized data.
        """
        # Fetch finalized rows
        rows = FinalMappedTable.objects.filter(
            source_table_ref=source_tbl_name, 
            target_table_ref=target_tbl_name
        )
        
        # In a real scenario, you construct an UPDATE/INSERT SQL query here.
        # For now, we simulate success.
        return {"committed_rows": rows.count()}