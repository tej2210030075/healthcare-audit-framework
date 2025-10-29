import React from 'react';
import {
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Security,
  Warning,
  Assessment,
  AccountTree,
} from '@mui/icons-material';
import { useQuery } from 'react-query';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';

import api, { auditAPI } from '../services/api';

// Stat Card Component
const StatCard = ({ title, value, icon, color, subtitle }) => (
  <Card sx={{ height: '100%' }}>
    <CardContent>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Box
          sx={{
            backgroundColor: `${color}.light`,
            borderRadius: 1,
            p: 1,
            mr: 2,
          }}
        >
          {icon}
        </Box>
        <Box>
          <Typography variant="h4" component="div" color={color}>
            {value}
          </Typography>
          <Typography variant="h6" color="text.secondary">
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>
    </CardContent>
  </Card>
);

// Chart Colors
const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const Dashboard = () => {
  // Fetch dashboard data
  const { data: stats, isLoading: statsLoading, error: statsError } = useQuery(
    'auditStats',
    () => auditAPI.getStats(),
    { refetchInterval: 30000 } // Refresh every 30 seconds
  );

  const { data: recentEntries, isLoading: entriesLoading } = useQuery(
    'recentAuditEntries',
    () => auditAPI.getEntries({ limit: 10, sortBy: 'createdAt', sortOrder: 'desc' }),
    { refetchInterval: 30000 }
  );

  const { data: anomalyTrends, isLoading: trendsLoading } = useQuery(
    'anomalyTrends',
    () => auditAPI.getAnomalyTrends(),
    { refetchInterval: 60000 } // Refresh every minute
  );

  if (statsLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (statsError) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        Failed to load dashboard data: {statsError.message}
      </Alert>
    );
  }

  // Mock data for charts (replace with real data)
  const anomalyTrendData = [
    { time: '00:00', anomalies: 2, total: 45 },
    { time: '04:00', anomalies: 1, total: 23 },
    { time: '08:00', anomalies: 8, total: 156 },
    { time: '12:00', anomalies: 12, total: 234 },
    { time: '16:00', anomalies: 6, total: 189 },
    { time: '20:00', anomalies: 3, total: 87 },
  ];

  const riskLevelData = [
    { name: 'Low', value: stats?.data?.totalEntries - stats?.data?.anomalousEntries || 0 },
    { name: 'Medium', value: Math.floor((stats?.data?.anomalousEntries || 0) * 0.6) },
    { name: 'High', value: Math.floor((stats?.data?.anomalousEntries || 0) * 0.3) },
    { name: 'Critical', value: stats?.data?.criticalEntries || 0 },
  ];

  const departmentData = [
    { department: 'Emergency', accesses: 234, anomalies: 12 },
    { department: 'Cardiology', accesses: 189, anomalies: 8 },
    { department: 'Radiology', accesses: 156, anomalies: 6 },
    { department: 'Pharmacy', accesses: 98, anomalies: 3 },
    { department: 'Lab', accesses: 87, anomalies: 2 },
  ];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        EHR Audit Dashboard
      </Typography>
      
      {/* Key Metrics */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Accesses"
            value={stats?.data?.totalEntries?.toLocaleString() || '0'}
            icon={<Security color="primary" />}
            color="primary"
            subtitle="Last 24 hours"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Anomalies Detected"
            value={stats?.data?.anomalousEntries?.toLocaleString() || '0'}
            icon={<Warning color="warning" />}
            color="warning"
            subtitle={`${stats?.data?.anomalyRate || 0}% of total`}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="High Risk Events"
            value={stats?.data?.highRiskEntries?.toLocaleString() || '0'}
            icon={<Assessment color="error" />}
            color="error"
            subtitle="Requires immediate attention"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Blockchain Entries"
            value="1,234" // Replace with real data
            icon={<AccountTree color="success" />}
            color="success"
            subtitle="Immutable audit trail"
          />
        </Grid>
      </Grid>

      {/* Charts Row */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        {/* Anomaly Trends */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 2, height: 400 }}>
            <Typography variant="h6" gutterBottom>
              Anomaly Detection Trends (24h)
            </Typography>
            <ResponsiveContainer width="100%" height="90%">
              <LineChart data={anomalyTrendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="#8884d8"
                  name="Total Accesses"
                />
                <Line
                  type="monotone"
                  dataKey="anomalies"
                  stroke="#82ca9d"
                  name="Anomalies"
                />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Risk Level Distribution */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, height: 400 }}>
            <Typography variant="h6" gutterBottom>
              Risk Level Distribution
            </Typography>
            <ResponsiveContainer width="100%" height="90%">
              <PieChart>
                <Pie
                  data={riskLevelData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {riskLevelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Department Analysis */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 2, height: 400 }}>
            <Typography variant="h6" gutterBottom>
              Department Access Analysis
            </Typography>
            <ResponsiveContainer width="100%" height="90%">
              <BarChart data={departmentData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="department" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="accesses" fill="#8884d8" name="Total Accesses" />
                <Bar dataKey="anomalies" fill="#82ca9d" name="Anomalies" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Recent High-Risk Events */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, height: 400 }}>
            <Typography variant="h6" gutterBottom>
              Recent High-Risk Events
            </Typography>
            <Box sx={{ maxHeight: 320, overflow: 'auto' }}>
              {entriesLoading ? (
                <CircularProgress size={24} />
              ) : (
                recentEntries?.data?.entries
                  ?.filter(entry => entry.aiAnalysis?.riskLevel === 'HIGH' || entry.aiAnalysis?.riskLevel === 'CRITICAL')
                  ?.slice(0, 5)
                  ?.map((entry, index) => (
                    <Alert
                      key={entry._id}
                      severity={entry.aiAnalysis.riskLevel === 'CRITICAL' ? 'error' : 'warning'}
                      sx={{ mb: 1 }}
                    >
                      <Typography variant="body2">
                        <strong>{entry.userId}</strong> accessed {entry.patientId}
                      </Typography>
                      <Typography variant="caption" display="block">
                        {new Date(entry.createdAt).toLocaleString()}
                      </Typography>
                      <Typography variant="caption" display="block">
                        {entry.aiAnalysis.explanation}
                      </Typography>
                    </Alert>
                  )) || (
                  <Typography variant="body2" color="text.secondary">
                    No high-risk events in recent activity
                  </Typography>
                )
              )}
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;