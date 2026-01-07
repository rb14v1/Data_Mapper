import React, { useState, useEffect } from 'react';
import {
    Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Typography, Grid
} from '@mui/material';

interface Props {
    isOpen: boolean;
    row: any;
    onClose: () => void;
    onSave: (rowId: number, updatedData: any) => void;
}

export const EditRowModal: React.FC<Props> = ({ isOpen, row, onClose, onSave }) => {
    const [formData, setFormData] = useState<any>({});

    useEffect(() => {
        if (row && row.final_data) {
            setFormData({ ...row.final_data });
        }
    }, [row]);

    const handleChange = (key: string, value: string) => {
        setFormData((prev: any) => ({ ...prev, [key]: value }));
    };

    const handleSave = () => {
        onSave(row.id, formData);
        onClose();
    };

    if (!row) return null;

    return (
        <Dialog open={isOpen} onClose={onClose} maxWidth="md" fullWidth>
            <DialogTitle className="bg-gray-50 border-b border-gray-200">
                <Typography variant="h6" className="font-bold text-gray-800">
                    Edit Full Record (ID: {row.id})
                </Typography>
            </DialogTitle>

            <DialogContent className="p-6">
                <Grid container spacing={3} className="mt-2">
                    {Object.keys(formData).map((key) => (
                        <Grid size={{ xs: 12, sm: 6 }} key={key}>
                            <TextField
                                label={key.toUpperCase()}
                                value={formData[key] || ''}
                                onChange={(e) => handleChange(key, e.target.value)}
                                fullWidth
                                variant="outlined"
                                size="small"
                                InputLabelProps={{ className: 'font-bold text-gray-500' }}
                            />
                        </Grid>

                    ))}
                </Grid>
            </DialogContent>

            <DialogActions className="p-4 border-t border-gray-200 bg-gray-50">
                <Button onClick={onClose} className="text-gray-600 font-bold capitalize">Cancel</Button>
                <Button
                    onClick={handleSave}
                    variant="contained"
                    className="bg-[#008080] hover:bg-[#006666] font-bold capitalize px-6"
                >
                    Update Record
                </Button>
            </DialogActions>
        </Dialog>
    );
};