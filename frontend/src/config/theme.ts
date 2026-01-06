import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    primary: {
      main: '#008080', // Version 1 Teal
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#f5f5f5', // Light Grey
      contrastText: '#333333',
    },
    error: {
      main: '#d32f2f', // Red for Conflicts
    },
    background: {
      default: '#f8f9fa', // Very light grey bg
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h6: {
      fontWeight: 600,
      color: '#333',
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none', // No ALL CAPS
          borderRadius: '8px',
          fontWeight: 600,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.05)', // Soft shadow
          borderRadius: '12px',
        },
      },
    },
  },
});