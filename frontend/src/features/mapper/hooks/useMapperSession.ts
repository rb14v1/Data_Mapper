import { useState } from 'react';
import { mapperService } from '../api/mapperService';

export const useMapperSession = () => {
  const [activeStep, setActiveStep] = useState(0);
  
  // Selection State
  const [selectedSourceSys, setSelectedSourceSys] = useState<number | null>(null);
  const [selectedSourceTable, setSelectedSourceTable] = useState<any | null>(null);
  const [selectedTargetTable, setSelectedTargetTable] = useState<any | null>(null);

  // Mapping State
  const [mappings, setMappings] = useState<any[]>([]);
  
  // Data State
  const [finalData, setFinalData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const resetSession = () => {
    setActiveStep(0);
    // Keep System selected (user likely wants same DB), but reset tables
    setSelectedSourceTable(null);
    setSelectedTargetTable(null);
    setMappings([]);
    setFinalData([]);
  };

  const handleNext = async () => {
    // --- 1. CRITICAL VALIDATION (The Fix) ---
    if (activeStep === 0) {
      if (!selectedSourceTable || !selectedTargetTable) {
        alert("Please select both a Source Table and a Target Table first.");
        return; 
      }
    }

    setIsLoading(true);
    try {
      // Step 1 -> 2: Process Mappings
      if (activeStep === 1) {
        // Double check safety
        if (!selectedSourceTable || !selectedTargetTable) {
           console.error("Missing tables in step 1");
           setIsLoading(false);
           return;
        }

        await mapperService.saveMappings({
          source_table_id: selectedSourceTable.id,
          target_table_id: selectedTargetTable.id,
          mappings
        });
        await mapperService.processMapping(selectedSourceTable.id, selectedTargetTable.id);
        const res = await mapperService.getFinalData(selectedSourceTable.table_name, selectedTargetTable.target_table_name);
        setFinalData(res.data);
      }

      // Step 2 -> Loop Back
      if (activeStep === 2) {
        resetSession(); 
        return;
      }

      setActiveStep((prev) => prev + 1);

    } catch (error) {
      console.error("Step Failed", error);
      alert("Something went wrong. Please check console.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => setActiveStep((prev) => prev - 1);

  return {
    activeStep,
    handleNext,
    handleBack,
    isLoading,
    selection: {
      selectedSourceSys, setSelectedSourceSys,
      selectedSourceTable, setSelectedSourceTable,
      selectedTargetTable, setSelectedTargetTable
    },
    mapping: { mappings, setMappings },
    data: { finalData, setFinalData }
  };
};