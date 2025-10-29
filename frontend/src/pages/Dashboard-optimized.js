import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
} from '@mui/material';
import {
  Security,
  People,
  Assessment,
  Warning,
} from '@mui/icons-material';

// Lightweight dashboard with minimal API calls
const Dashboard = () => {
  const [stats, setStats] = useState({
    totalAudits: 0,
    activeUsers: 0,
    anomalies: 0,
    systemHealth: 'Healthy'
  });

  // Memoized stats to prevent unnecessary re-renders
  const memoizedStats = useMemo(() => [
    {
      title: 'Total Audit Entries',
      value: stats.totalAudits,
      icon: <Assessment sx={{ fontSize: 40, color: '#1976d2' }} />,
      color: '#e3f2fd'
    },
    {
      title: 'Active Users',
      value: stats.activeUsers,
      icon: <People sx={{ fontSize: 40, color: '#388e3c' }} />,
      color: '#e8f5e8'
    },
    {
      title: 'Anomalies Detected',
      value: stats.anomalies,
      icon: <Warning sx={{ fontSize: 40, color: '#f57c00' }} />,
      color: '#fff3e0'
    },
    {
      title: 'System Status',
      value: stats.systemHealth,
      icon: <Security sx={{ fontSize: 40, color: '#7b1fa2' }} />,
      color: '#f3e5f5'
    }
  ], [stats]);

  useEffect(() => {
    // Simulate data loading with minimal delay
    const loadStats = () => {
      setStats({
        totalAudits: 1247,
        activeUsers: 23,
        anomalies: 3,
        systemHealth: 'Healthy'
      });
    };

    loadStats();
  }, []);

  return (
    <Box sx={{ flexGrow: 1, p: 2 }}>
      <Typography variant="h4" gutterBottom sx={{ mb: 3 }}>
        EHR Audit Dashboard
      </Typography>

      <Grid container spacing={3}>
        {memoizedStats.map((stat, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card sx={{ height: '100%', backgroundColor: stat.color }}>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="textSecondary" gutterBottom variant="body2">
                      {stat.title}
                    </Typography>
                    <Typography variant="h5" component="div">
                      {stat.value}
                    </Typography>
                  </Box>
                  {stat.icon}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 2, height: 300 }}>
            <Typography variant="h6" gutterBottom>
              Recent Activity
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Activity monitoring is active. System is operating normally.
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, height: 300 }}>
            <Typography variant="h6" gutterBottom>
              System Health
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" sx={{ mb: 1 }}>
                ✅ Backend API: Online
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                ✅ Database: Connected
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                ✅ AI Engine: Running
              </Typography>
              <Typography variant="body2">
                ✅ Blockchain: Operational
              </Typography>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;