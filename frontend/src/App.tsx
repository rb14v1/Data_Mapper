import { ThemeProvider, CssBaseline } from '@mui/material';
import { theme } from './config/theme';
import { MainLayout } from './layouts/MainLayout';
import { DataMapperPage } from './pages/DataMapperPage';

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <MainLayout>
        <DataMapperPage />
      </MainLayout>
    </ThemeProvider>
  );
}

export default App;