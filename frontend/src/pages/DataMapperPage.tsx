import React from 'react';
import { Stepper, Step, StepLabel, Card, CardContent, Button, CircularProgress, Typography } from '@mui/material';
import { useMapperSession } from '../features/mapper/hooks/useMapperSession';
import { SelectionStep } from '../features/mapper/components/SelectionStep';
import { MappingStep } from '../features/mapper/components/MappingStep';
import { ReviewStep } from '../features/mapper/components/ReviewStep';

const steps = ['Select Data', 'Map Columns', 'Review & Commit'];

export const DataMapperPage: React.FC = () => {
  const session = useMapperSession();

  const renderStep = () => {
    switch (session.activeStep) {
      case 0: return <SelectionStep session={session} />;
      case 1: return <MappingStep session={session} />;
      case 2: return <ReviewStep session={session} />;
      default: return <SelectionStep session={session} />;
    }
  };

  return (
    <Card className="min-h-[85vh] flex flex-col shadow-lg rounded-xl border border-gray-100">
      <CardContent className="flex-1 flex flex-col p-8">
        
        {/* Header Title */}
        <Typography variant="h5" className="mb-8 font-bold text-[#2c3e50] text-center">
          {steps[session.activeStep]}
        </Typography>

        <Stepper activeStep={session.activeStep} alternativeLabel className="mb-12">
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel 
                StepIconProps={{
                  classes: {
                    root: 'text-gray-300',
                    active: 'text-[#008080]',
                    completed: 'text-[#008080]',
                  }
                }}
              >
                <span className="font-semibold">{label}</span>
              </StepLabel>
            </Step>
          ))}
        </Stepper>

        <div className="flex-grow">
          {session.isLoading ? (
            <div className="flex justify-center items-center h-[400px]">
              <CircularProgress className="text-[#008080]" size={60} thickness={4} />
            </div>
          ) : (
            renderStep()
          )}
        </div>

        {/* Footer Navigation */}
        <div className="flex justify-between mt-12 pt-6 border-t border-gray-100">
          
          {/* Back Button (Hidden on Step 0) */}
          <Button 
            disabled={session.activeStep === 0} 
            onClick={session.handleBack} 
            className={`mr-2 text-gray-500 font-bold capitalize hover:bg-gray-50 ${session.activeStep === 0 ? 'opacity-0' : 'opacity-100'}`}
            variant="text"
          >
            Back
          </Button>
          
          {/* Next Button - HIDDEN ON STEP 0 to prevent confusion/errors */}
          {session.activeStep > 0 && (
            <Button 
              variant="contained" 
              onClick={session.handleNext}
              size="large"
              className="bg-[#008080] hover:bg-[#006666] px-8 font-bold capitalize shadow-md"
            >
              {session.activeStep === steps.length - 1 ? 'Finish & Map Next' : 'Next Step'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};