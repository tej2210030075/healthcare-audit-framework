import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  LinearProgress,
  Alert,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Divider
} from '@mui/material';
import {
  Warning,
  Security,
  TrendingUp,
  Psychology,
  Timeline,
  Refresh
} from '@mui/icons-material';

const AnomalyDetection = () => {
  const [loading, setLoading] = useState(true);
  const [anomalies, setAnomalies] = useState([]);
  const [stats, setStats] = useState({
    totalAnomalies: 0,
    highRisk: 0,
    resolved: 0,
    accuracy: 94.2
  });
  const [timeRange, setTimeRange] = useState('24h');
  const [riskFilter, setRiskFilter] = useState('ALL');

  useEffect(() => {
    loadAnomalyData();
  }, [timeRange, riskFilter]);

  const loadAnomalyData = async () => {
    setLoading(true);
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Generate mock anomaly data
    const mockAnomalies = generateMockAnomalies();
    setAnomalies(mockAnomalies);
    
    // Calculate stats
    const highRisk = mockAnomalies.filter(a => a.riskLevel === 'HIGH').length;
    const resolved = mockAnomalies.filter(a => a.status === 'RESOLVED').length;
    
    setStats({
      totalAnomalies: mockAnomalies.length,
      highRisk,
      resolved,
      accuracy: 94.2
    });
    
    setLoading(false);
  };

  const generateMockAnomalies = () => {
    const anomalyTypes = [
      'Unusual access time',
      'Multiple failed login attempts',
      'Access from unusual location',
      'High frequency data access',
      'Unauthorized patient record access',
      'Bulk data export attempt',
      'After-hours system access',
      'Privilege escalation attempt'
    ];
    
    const riskLevels = ['HIGH', 'MEDIUM', 'LOW'];
    const statuses = ['ACTIVE', 'INVESTIGATING', 'RESOLVED', 'FALSE_POSITIVE'];
    const users = ['Dr. Smith', 'Nurse Johnson', 'Admin User', 'Dr. Brown', 'Tech Support'];
    
    return Array.from({ length: 15 }, (_, i) => ({
      id: `anomaly_${i}`,
      type: anomalyTypes[Math.floor(Math.random() * anomalyTypes.length)],
      riskLevel: riskLevels[Math.floor(Math.random() * riskLevels.length)],
      status: statuses[Math.floor(Math.random() * statuses.length)],
      user: users[Math.floor(Math.random() * users.length)],
      confidence: Math.floor(Math.random() * 30) + 70, // 70-100%
      detectedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
      patientId: `P00${Math.floor(Math.random() * 3) + 1}`,
      description: 'Anomalous behavior detected in user access patterns',
      aiModel: 'Isolation Forest v2.1'
    }));
  };

  const getRiskColor = (riskLevel) => {
    switch (riskLevel) {
      case 'HIGH': return 'error';
      case 'MEDIUM': return 'warning';
      case 'LOW': return 'info';
      default: return 'default';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'ACTIVE': return 'error';
      case 'INVESTIGATING': return 'warning';
      case 'RESOLVED': return 'success';
      case 'FALSE_POSITIVE': return 'default';
      default: return 'default';
    }
  };

  const filteredAnomalies = anomalies.filter(anomaly => 
    riskFilter === 'ALL' || anomaly.riskLevel === riskFilter
  );

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 2 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" gutterBottom>
          AI Anomaly Detection
        </Typography>
        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={loadAnomalyData}
        >
          Refresh
        </Button>
      </Box>

      {/* Alert for high-risk anomalies */}
      {stats.highRisk > 0 && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          <strong>{stats.highRisk} high-risk anomalies</strong> detected and require immediate attention.
        </Alert>
      )}

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Warning sx={{ fontSize: 40, color: '#f57c00', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats.totalAnomalies}</Typography>
                  <Typography color="textSecondary">Total Anomalies</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Security sx={{ fontSize: 40, color: '#d32f2f', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats.highRisk}</Typography>
                  <Typography color="textSecondary">High Risk</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <TrendingUp sx={{ fontSize: 40, color: '#388e3c', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats.resolved}</Typography>
                  <Typography color="textSecondary">Resolved</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Psychology sx={{ fontSize: 40, color: '#1976d2', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats.accuracy}%</Typography>
                  <Typography color="textSecondary">AI Accuracy</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>Time Range</InputLabel>
              <Select
                value={timeRange}
                label="Time Range"
                onChange={(e) => setTimeRange(e.target.value)}
              >
                <MenuItem value="1h">Last Hour</MenuItem>
                <MenuItem value="24h">Last 24 Hours</MenuItem>
                <MenuItem value="7d">Last 7 Days</MenuItem>
                <MenuItem value="30d">Last 30 Days</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>Risk Level</InputLabel>
              <Select
                value={riskFilter}
                label="Risk Level"
                onChange={(e) => setRiskFilter(e.target.value)}
              >
                <MenuItem value="ALL">All Levels</MenuItem>
                <MenuItem value="HIGH">High Risk</MenuItem>
                <MenuItem value="MEDIUM">Medium Risk</MenuItem>
                <MenuItem value="LOW">Low Risk</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={6}>
            <Box display="flex" alignItems="center">
              <Timeline sx={{ mr: 1, color: '#1976d2' }} />
              <Typography variant="body2" color="textSecondary">
                AI Model: Isolation Forest v2.1 | Last Updated: {new Date().toLocaleString()}
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Anomalies Table */}
      <Paper>
        <Box p={2}>
          <Typography variant="h6" gutterBottom>
            Detected Anomalies ({filteredAnomalies.length})
          </Typography>
          <Divider sx={{ mb: 2 }} />
        </Box>
        
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Detected At</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>User</TableCell>
                <TableCell>Patient ID</TableCell>
                <TableCell>Risk Level</TableCell>
                <TableCell>Confidence</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>AI Model</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredAnomalies.map((anomaly) => (
                <TableRow key={anomaly.id} hover>
                  <TableCell>
                    {anomaly.detectedAt.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight="medium">
                      {anomaly.type}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {anomaly.description}
                    </Typography>
                  </TableCell>
                  <TableCell>{anomaly.user}</TableCell>
                  <TableCell>{anomaly.patientId}</TableCell>
                  <TableCell>
                    <Chip
                      label={anomaly.riskLevel}
                      color={getRiskColor(anomaly.riskLevel)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Box display="flex" alignItems="center">
                      <LinearProgress
                        variant="determinate"
                        value={anomaly.confidence}
                        sx={{ width: 60, mr: 1 }}
                      />
                      <Typography variant="body2">
                        {anomaly.confidence}%
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={anomaly.status.replace('_', ' ')}
                      color={getStatusColor(anomaly.status)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="textSecondary">
                      {anomaly.aiModel}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
};

export default AnomalyDetection;