import React, { useState } from 'react';
import { Stepper, Step, StepLabel, Card, CardContent, Button, CircularProgress, Typography } from '@mui/material';
import { useMapperSession } from '../features/mapper/hooks/useMapperSession';
import { SelectionStep } from '../features/mapper/components/SelectionStep';
import { MappingStep } from '../features/mapper/components/MappingStep';
import { ReviewStep } from '../features/mapper/components/ReviewStep';
import { FinalDataPage } from './FinalDataPage';

const steps = ['Select Data', 'Map Columns', 'Review & Commit'];

export const DataMapperPage: React.FC = () => {
  const session = useMapperSession();
  
  // State to manage "Full Table View" overlay
  const [showHistory, setShowHistory] = useState(false);
  const [historySource, setHistorySource] = useState<'SELECTION' | 'REVIEW'>('SELECTION');

  // Open History from Step 1
  const handleViewHistoryFromSelection = () => {
    setHistorySource('SELECTION');
    setShowHistory(true);
  };

  // Open History from Step 3
  const handleViewHistoryFromReview = () => {
    setHistorySource('REVIEW');
    setShowHistory(true);
  };

  // Close History (Go Back)
  const handleCloseHistory = () => {
    setShowHistory(false);
  };

  // 🔄 NEW: Map Next Logic (Resets everything)
  const handleMapNext = () => {
    setShowHistory(false); // Close history view if open
    session.selection.setSelectedSourceTable(null);
    session.selection.setSelectedTargetTable(null);
    // Reload page to ensure clean state or reset via hook if available
    window.location.reload(); 
  };

  const handleCommitSuccess = () => {
    console.log("Commit successful");
  };

  // --- FULL PAGE VIEW ---
  if (showHistory) {
    const currentIds = historySource === 'REVIEW' ? session.data.finalData.map((r: any) => r.id) : [];

    return (
      <Card className="min-h-[90vh] shadow-sm rounded-xl border border-gray-200">
        <CardContent className="p-8 h-full">
           <FinalDataPage 
             sourceTable={session.selection.selectedSourceTable?.table_name}
             targetTable={session.selection.selectedTargetTable?.target_table_name}
             onBack={handleCloseHistory}
             onMapNext={handleMapNext} // ✅ Passed Here
             currentSessionIds={currentIds}
           />
        </CardContent>
      </Card>
    );
  }

  // --- WIZARD STEPS ---
  const renderStep = () => {
    switch (session.activeStep) {
      case 0: return (
        <SelectionStep 
          session={session} 
          onViewHistory={handleViewHistoryFromSelection} 
        />
      );
      case 1: return <MappingStep session={session} />;
      case 2: return (
        <ReviewStep 
          session={session} 
          onViewHistory={handleViewHistoryFromReview}
          onCommitSuccess={handleCommitSuccess}
          onMapNext={handleMapNext} // ✅ Passed Here
        />
      );
      default: return <SelectionStep session={session} />;
    }
  };

  return (
    <Card className="min-h-[85vh] flex flex-col shadow-sm rounded-xl border border-gray-200">
      <CardContent className="flex-1 flex flex-col p-8">
        <Typography variant="h5" className="mb-8 font-bold text-[#2c3e50] text-center tracking-tight">
          {steps[session.activeStep]}
        </Typography>

        <Stepper activeStep={session.activeStep} alternativeLabel className="mb-12">
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel StepIconProps={{ classes: { active: 'text-[#008080]', completed: 'text-[#008080]' } }}>
                <span className="font-bold text-gray-700">{label}</span>
              </StepLabel>
            </Step>
          ))}
        </Stepper>

        <div className="flex-grow">
          {session.isLoading ? (
            <div className="flex justify-center items-center h-[400px]">
              <CircularProgress className="text-[#008080]" size={50} thickness={4} />
            </div>
          ) : (
            renderStep()
          )}
        </div>

        <div className="flex justify-between mt-12 pt-6 border-t border-gray-100">
          <Button 
            disabled={session.activeStep === 0} 
            onClick={session.handleBack} 
            className={`mr-2 text-gray-500 font-bold capitalize hover:bg-gray-50 ${session.activeStep === 0 ? 'opacity-0' : 'opacity-100'}`}
          >
            Back
          </Button>
          
          {session.activeStep < 2 && session.activeStep > 0 && (
            <Button 
              variant="contained" 
              onClick={session.handleNext} 
              size="large" 
              className="bg-[#008080] hover:bg-[#006666] font-bold shadow-md capitalize px-8"
            >
              Next Step
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};