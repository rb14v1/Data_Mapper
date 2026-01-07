from django.db import models

class SourceSystemDB(models.Model):
    """
    Acts as the 'Database' container for source systems.
    """
    system_name = models.CharField(max_length=255, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.system_name

class SourceTablesList(models.Model):
    """
    Lists the actual physical tables available inside a Source System.
    """
    source_system = models.ForeignKey(SourceSystemDB, on_delete=models.CASCADE, related_name="tables")
    table_name = models.CharField(max_length=255, help_text="Exact name of the table in the DB")
    
    def __str__(self):
        return f"{self.source_system.system_name} - {self.table_name}"

class TargetSystem(models.Model):
    """
    Lists the Gold Standard Target Tables.
    """
    target_table_name = models.CharField(max_length=255, unique=True, help_text="Exact name of the target table in the DB")
    
    def __str__(self):
        return self.target_table_name

class IntermediaryMappingRules(models.Model):
    """
    Stores the mapping configuration before processing.
    """
    source_table = models.ForeignKey(SourceTablesList, on_delete=models.CASCADE)
    target_table = models.ForeignKey(TargetSystem, on_delete=models.CASCADE)
    source_column = models.CharField(max_length=255)
    target_column = models.CharField(max_length=255)
    is_primary_key = models.BooleanField(default=False, help_text="Used to match rows between source and target")

class MappingMemory(models.Model):
    """ 
    🧠 The Brain: Remembers approved column & value mappings 
    Used for Auto-Learning from user actions.
    """
    source_term = models.CharField(max_length=255) # e.g., "Bangalore" or "Emp_ID"
    target_term = models.CharField(max_length=255) # e.g., "Bengaluru" or "EmployeeID"
    category = models.CharField(max_length=50, choices=[('COLUMN', 'Column'), ('VALUE', 'Value')]) 
    confidence_score = models.IntegerField(default=100)
    created_at = models.DateTimeField(auto_now_add=True)

class FinalMappedTable(models.Model):
    """
    The WORKHORSE. Only this table is editable.
    Stores merged data, conflicts, and user decisions.
    """
    CONFLICT_STATUS_CHOICES = [
        ('CLEAN', 'Clean'),
        ('NEW_ROW', 'New Row'),
        ('CONFLICT', 'Conflict'),
        ('PARTIAL', 'Partial Match'), # New status for "Fuzzy" matches
        ('RESOLVED', 'Resolved'),
    ]

    DECISION_CHOICES = [
        ('PENDING', 'Pending'),
        ('SOURCE', 'Source Value'),
        ('TARGET', 'Target Value'),
        ('MANUAL', 'Manual Entry'),
    ]

    # --- Expanded Audit References ---
    source_system_name = models.CharField(max_length=255, default="Unknown")
    source_table_ref = models.CharField(max_length=255)
    target_system_name = models.CharField(max_length=255, default="Target_DB") 
    target_table_ref = models.CharField(max_length=255)
    
    # Stores the actual row data (e.g., {'id': 1, 'name': 'John'})
    final_data = models.JSONField(default=dict)
    
    # Stores conflict details (e.g., {'name': {'source': 'John', 'target': 'Jon'}})
    conflict_details = models.JSONField(default=dict, blank=True)
    
    # --- New Audit Logs ---
    col_map_log = models.TextField(blank=True, help_text="Format: col1>colA, col2>colB")
    data_map_log = models.TextField(blank=True, help_text="Format: val1>val2")
    
    conflict_status = models.CharField(max_length=20, choices=CONFLICT_STATUS_CHOICES, default='CLEAN')
    user_decision = models.CharField(max_length=20, choices=DECISION_CHOICES, default='PENDING')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)