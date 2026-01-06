import React from 'react';
import { AppBar, Toolbar, Container, Typography } from '@mui/material';
import logo from '../assets/Version1.png'; // Ensure this matches your file name

export const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9fa]">
      
      {/* Header */}
      <AppBar position="static" color="inherit" elevation={1} className="bg-white shadow-sm">
        <Toolbar className="flex justify-between">
          <div className="flex items-center gap-4">
            {/* Version 1 Logo */}
            <img src={logo} alt="Version 1 Logo" className="h-10" />
            <Typography variant="h6" className="text-[#008080] font-bold tracking-tight">
              DataMapper
            </Typography>
          </div>
          <Typography variant="caption" className="text-gray-500 font-medium">
            v1.0.0 (Enterprise Edition)
          </Typography>
        </Toolbar>
      </AppBar>

      {/* Content */}
      <Container maxWidth="xl" className="mt-8 mb-8 flex-1">
        {children}
      </Container>

      {/* Footer */}
      <footer className="py-6 px-4 mt-auto bg-[#2c3e50] text-white">
        <Container maxWidth="xl" className="flex justify-between items-center">
          <Typography variant="body2" className="text-white/70">
            © {new Date().getFullYear()} Version 1 Data Solutions. All rights reserved.
          </Typography>
        </Container>
      </footer>
    </div>
  );
};