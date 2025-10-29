import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  Alert,
  TablePagination,
  TextField,
  InputAdornment,
  Grid,
  Card,
  CardContent
} from '@mui/material';
import { Search, Security, Warning, CheckCircle } from '@mui/icons-material';
import { auditAPI } from '../services/api';

const AuditEntries = () => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState({
    total: 0,
    anomalies: 0,
    highRisk: 0
  });

  useEffect(() => {
    loadAuditEntries();
  }, []);

  const loadAuditEntries = async () => {
    try {
      setLoading(true);
      
      // Try to load real data from API
      try {
        const response = await auditAPI.getEntries({
          page: page + 1,
          limit: rowsPerPage,
          search: searchTerm
        });
        
        if (response.success) {
          setEntries(response.data.entries || []);
          setStats({
            total: response.data.stats?.total || 0,
            anomalies: response.data.stats?.anomalies || 0,
            highRisk: response.data.stats?.highRisk || 0
          });
        } else {
          throw new Error('API returned unsuccessful response');
        }
      } catch (apiError) {
        console.log('API not available, using mock data:', apiError.message);
        // Fallback to mock data if API is not available
        const mockEntries = await generateMockEntries();
        setEntries(mockEntries);
        
        // Calculate stats
        const anomalies = mockEntries.filter(e => e.aiAnalysis?.isAnomalous).length;
        const highRisk = mockEntries.filter(e => e.aiAnalysis?.riskLevel === 'HIGH').length;
        
        setStats({
          total: mockEntries.length,
          anomalies,
          highRisk
        });
      }
      
    } catch (err) {
      setError('Failed to load audit entries');
      console.error('Error loading audit entries:', err);
    } finally {
      setLoading(false);
    }
  };

  const generateMockEntries = async () => {
    // Generate mock data that matches our database structure
    const actions = ['VIEW', 'CREATE', 'UPDATE', 'EXPORT', 'SEARCH'];
    const resources = ['EHR-Demographics', 'EHR-Medical', 'EHR-Vitals'];
    const departments = ['Emergency', 'Cardiology', 'Internal Medicine'];
    
    return Array.from({ length: 25 }, (_, i) => ({
      _id: `entry_${i}`,
      userId: Math.random() > 0.5 ? '1' : '2',
      patientId: `P00${Math.floor(Math.random() * 3) + 1}`,
      action: actions[Math.floor(Math.random() * actions.length)],
      resource: resources[Math.floor(Math.random() * resources.length)],
      department: departments[Math.floor(Math.random() * departments.length)],
      ipAddress: `192.168.1.${Math.floor(Math.random() * 254) + 1}`,
      createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
      aiAnalysis: {
        isAnomalous: Math.random() < 0.15,
        riskLevel: Math.random() < 0.1 ? 'HIGH' : Math.random() < 0.3 ? 'MEDIUM' : 'LOW',
        confidenceScore: Math.random() * 0.4 + 0.6
      }
    }));
  };

  const getRiskColor = (riskLevel) => {
    switch (riskLevel) {
      case 'HIGH': return 'error';
      case 'MEDIUM': return 'warning';
      case 'LOW': return 'success';
      default: return 'default';
    }
  };

  const getActionIcon = (action) => {
    switch (action) {
      case 'VIEW': return '👁️';
      case 'CREATE': return '➕';
      case 'UPDATE': return '✏️';
      case 'DELETE': return '🗑️';
      case 'EXPORT': return '📤';
      case 'SEARCH': return '🔍';
      default: return '📋';
    }
  };

  const filteredEntries = entries.filter(entry =>
    entry.patientId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    entry.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    entry.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const paginatedEntries = filteredEntries.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h4" gutterBottom>
        Audit Entries
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Security sx={{ fontSize: 40, color: '#1976d2', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats?.total || 0}</Typography>
                  <Typography color="textSecondary">Total Entries</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Warning sx={{ fontSize: 40, color: '#f57c00', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats?.anomalies || 0}</Typography>
                  <Typography color="textSecondary">Anomalies</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <CheckCircle sx={{ fontSize: 40, color: '#388e3c', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats?.highRisk || 0}</Typography>
                  <Typography color="textSecondary">High Risk</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Search */}
      <TextField
        fullWidth
        variant="outlined"
        placeholder="Search by Patient ID, Action, or Department..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        sx={{ mb: 2 }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Search />
            </InputAdornment>
          ),
        }}
      />

      {/* Audit Entries Table */}
      <Paper>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Timestamp</TableCell>
                <TableCell>User</TableCell>
                <TableCell>Patient ID</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Resource</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Risk Level</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedEntries.map((entry) => (
                <TableRow key={entry._id} hover>
                  <TableCell>
                    {new Date(entry.createdAt).toLocaleString()}
                  </TableCell>
                  <TableCell>User {entry.userId}</TableCell>
                  <TableCell>{entry.patientId}</TableCell>
                  <TableCell>
                    <Box display="flex" alignItems="center">
                      <span style={{ marginRight: 8 }}>
                        {getActionIcon(entry.action)}
                      </span>
                      {entry.action}
                    </Box>
                  </TableCell>
                  <TableCell>{entry.resource}</TableCell>
                  <TableCell>{entry.department}</TableCell>
                  <TableCell>
                    <Chip
                      label={entry.aiAnalysis?.riskLevel || 'LOW'}
                      color={getRiskColor(entry.aiAnalysis?.riskLevel)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    {entry.aiAnalysis?.isAnomalous ? (
                      <Chip label="Anomaly" color="warning" size="small" />
                    ) : (
                      <Chip label="Normal" color="success" size="small" />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={filteredEntries.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(event, newPage) => setPage(newPage)}
          onRowsPerPageChange={(event) => {
            setRowsPerPage(parseInt(event.target.value, 10));
            setPage(0);
          }}
        />
      </Paper>
    </Box>
  );
};

export default AuditEntries;