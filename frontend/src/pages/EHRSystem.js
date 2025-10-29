import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Alert,
  Box,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  Divider
} from '@mui/material';
import {
  Search as SearchIcon,
  Person as PersonIcon,
  Visibility as ViewIcon,
  Edit as EditIcon,
  Warning as WarningIcon
} from '@mui/icons-material';
import api from '../services/api';

function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`ehr-tabpanel-${index}`}
      aria-labelledby={`ehr-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

export default function EHRSystem() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientDetails, setPatientDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setError('Please enter a search query');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await api.get(`/ehr/patients/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchResults(response.data.data.patients);
    } catch (err) {
      setError(err.response?.data?.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handlePatientSelect = async (patient) => {
    setSelectedPatient(patient);
    setLoading(true);
    setError('');

    try {
      const response = await api.get(`/ehr/patients/${patient.patientId}`);
      setPatientDetails(response.data.data);
      setDialogOpen(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load patient details');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const calculateAge = (dateOfBirth) => {
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Electronic Health Records System
      </Typography>

      {/* Search Section */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Patient Search
        </Typography>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={8}>
            <TextField
              fullWidth
              label="Search patients by ID, name, or email"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
              }}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <Button
              fullWidth
              variant="contained"
              onClick={handleSearch}
              disabled={loading}
              startIcon={<SearchIcon />}
            >
              {loading ? 'Searching...' : 'Search'}
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Error Display */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Search Results */}
      {searchResults.length > 0 && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Search Results ({searchResults.length} found)
          </Typography>
          <Grid container spacing={2}>
            {searchResults.map((patient) => (
              <Grid item xs={12} md={6} lg={4} key={patient.patientId}>
                <Card>
                  <CardContent>
                    <Box display="flex" alignItems="center" mb={1}>
                      <PersonIcon sx={{ mr: 1, color: 'primary.main' }} />
                      <Typography variant="h6">
                        {patient.firstName} {patient.lastName}
                      </Typography>
                    </Box>
                    <Typography color="text.secondary" gutterBottom>
                      ID: {patient.patientId}
                    </Typography>
                    <Typography variant="body2">
                      DOB: {formatDate(patient.dateOfBirth)}
                    </Typography>
                    <Typography variant="body2">
                      Age: {calculateAge(patient.dateOfBirth)} years
                    </Typography>
                    {patient.contactInfo?.phone && (
                      <Typography variant="body2">
                        Phone: {patient.contactInfo.phone}
                      </Typography>
                    )}
                  </CardContent>
                  <CardActions>
                    <Button
                      size="small"
                      startIcon={<ViewIcon />}
                      onClick={() => handlePatientSelect(patient)}
                    >
                      View Details
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Paper>
      )}

      {/* Patient Details Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>
          Patient Details
          {patientDetails && (
            <Typography variant="subtitle1" color="text.secondary">
              {patientDetails.firstName} {patientDetails.lastName} (ID: {patientDetails.patientId})
            </Typography>
          )}
        </DialogTitle>
        <DialogContent>
          {patientDetails && (
            <>
              <Tabs value={tabValue} onChange={handleTabChange} sx={{ borderBottom: 1, borderColor: 'divider' }}>
                <Tab label="Demographics" />
                <Tab label="Medical History" />
                <Tab label="Medications" />
                <Tab label="Vitals" />
                <Tab label="Recent Visits" />
                <Tab label="Access Log" />
              </Tabs>

              <TabPanel value={tabValue} index={0}>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    <Typography variant="h6" gutterBottom>Basic Information</Typography>
                    <Typography><strong>Name:</strong> {patientDetails.firstName} {patientDetails.lastName}</Typography>
                    <Typography><strong>Date of Birth:</strong> {formatDate(patientDetails.dateOfBirth)}</Typography>
                    <Typography><strong>Age:</strong> {calculateAge(patientDetails.dateOfBirth)} years</Typography>
                    <Typography><strong>Gender:</strong> {patientDetails.gender}</Typography>
                    <Typography><strong>SSN:</strong> {patientDetails.ssn}</Typography>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Typography variant="h6" gutterBottom>Contact Information</Typography>
                    {patientDetails.contactInfo?.phone && (
                      <Typography><strong>Phone:</strong> {patientDetails.contactInfo.phone}</Typography>
                    )}
                    {patientDetails.contactInfo?.email && (
                      <Typography><strong>Email:</strong> {patientDetails.contactInfo.email}</Typography>
                    )}
                    {patientDetails.address && (
                      <Typography>
                        <strong>Address:</strong> {patientDetails.address.street}, {patientDetails.address.city}, {patientDetails.address.state} {patientDetails.address.zipCode}
                      </Typography>
                    )}
                  </Grid>
                </Grid>
              </TabPanel>

              <TabPanel value={tabValue} index={1}>
                <Typography variant="h6" gutterBottom>Medical History</Typography>
                {patientDetails.medicalHistory?.length > 0 ? (
                  <List>
                    {patientDetails.medicalHistory.map((condition, index) => (
                      <React.Fragment key={index}>
                        <ListItem>
                          <ListItemText
                            primary={condition.condition}
                            secondary={
                              <>
                                <Typography variant="body2">
                                  Diagnosed: {formatDate(condition.diagnosedDate)}
                                </Typography>
                                <Chip 
                                  label={condition.status} 
                                  size="small" 
                                  color={condition.status === 'Active' ? 'error' : 'default'}
                                />
                                {condition.notes && (
                                  <Typography variant="body2" sx={{ mt: 1 }}>
                                    Notes: {condition.notes}
                                  </Typography>
                                )}
                              </>
                            }
                          />
                        </ListItem>
                        {index < patientDetails.medicalHistory.length - 1 && <Divider />}
                      </React.Fragment>
                    ))}
                  </List>
                ) : (
                  <Typography color="text.secondary">No medical history recorded</Typography>
                )}
              </TabPanel>

              <TabPanel value={tabValue} index={2}>
                <Typography variant="h6" gutterBottom>Current Medications</Typography>
                {patientDetails.medications?.length > 0 ? (
                  <List>
                    {patientDetails.medications
                      .filter(med => med.status === 'Active')
                      .map((medication, index) => (
                        <React.Fragment key={index}>
                          <ListItem>
                            <ListItemText
                              primary={medication.name}
                              secondary={
                                <>
                                  <Typography variant="body2">
                                    Dosage: {medication.dosage} - {medication.frequency}
                                  </Typography>
                                  <Typography variant="body2">
                                    Prescribed by: {medication.prescribedBy}
                                  </Typography>
                                  <Typography variant="body2">
                                    Started: {formatDate(medication.startDate)}
                                  </Typography>
                                </>
                              }
                            />
                          </ListItem>
                          {index < patientDetails.medications.filter(med => med.status === 'Active').length - 1 && <Divider />}
                        </React.Fragment>
                      ))}
                  </List>
                ) : (
                  <Typography color="text.secondary">No active medications</Typography>
                )}
              </TabPanel>

              <TabPanel value={tabValue} index={3}>
                <Typography variant="h6" gutterBottom>Recent Vitals</Typography>
                {patientDetails.vitals?.length > 0 ? (
                  <List>
                    {patientDetails.vitals
                      .sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt))
                      .slice(0, 5)
                      .map((vital, index) => (
                        <React.Fragment key={index}>
                          <ListItem>
                            <ListItemText
                              primary={`Recorded: ${formatDate(vital.recordedAt)}`}
                              secondary={
                                <Grid container spacing={2}>
                                  {vital.bloodPressure && (
                                    <Grid item xs={6}>
                                      <Typography variant="body2">
                                        BP: {vital.bloodPressure.systolic}/{vital.bloodPressure.diastolic} mmHg
                                      </Typography>
                                    </Grid>
                                  )}
                                  {vital.heartRate && (
                                    <Grid item xs={6}>
                                      <Typography variant="body2">
                                        HR: {vital.heartRate} bpm
                                      </Typography>
                                    </Grid>
                                  )}
                                  {vital.temperature && (
                                    <Grid item xs={6}>
                                      <Typography variant="body2">
                                        Temp: {vital.temperature}°F
                                      </Typography>
                                    </Grid>
                                  )}
                                  {vital.weight && (
                                    <Grid item xs={6}>
                                      <Typography variant="body2">
                                        Weight: {vital.weight} lbs
                                      </Typography>
                                    </Grid>
                                  )}
                                </Grid>
                              }
                            />
                          </ListItem>
                          {index < Math.min(patientDetails.vitals.length, 5) - 1 && <Divider />}
                        </React.Fragment>
                      ))}
                  </List>
                ) : (
                  <Typography color="text.secondary">No vitals recorded</Typography>
                )}
              </TabPanel>

              <TabPanel value={tabValue} index={4}>
                <Typography variant="h6" gutterBottom>Recent Visits</Typography>
                {patientDetails.visits?.length > 0 ? (
                  <List>
                    {patientDetails.visits
                      .sort((a, b) => new Date(b.date) - new Date(a.date))
                      .slice(0, 5)
                      .map((visit, index) => (
                        <React.Fragment key={index}>
                          <ListItem>
                            <ListItemText
                              primary={`${visit.type} Visit - ${formatDate(visit.date)}`}
                              secondary={
                                <>
                                  <Typography variant="body2">
                                    Provider: {visit.provider} ({visit.department})
                                  </Typography>
                                  <Typography variant="body2">
                                    Chief Complaint: {visit.chiefComplaint}
                                  </Typography>
                                  {visit.diagnosis && (
                                    <Typography variant="body2">
                                      Diagnosis: {visit.diagnosis}
                                    </Typography>
                                  )}
                                </>
                              }
                            />
                          </ListItem>
                          {index < Math.min(patientDetails.visits.length, 5) - 1 && <Divider />}
                        </React.Fragment>
                      ))}
                  </List>
                ) : (
                  <Typography color="text.secondary">No visits recorded</Typography>
                )}
              </TabPanel>

              <TabPanel value={tabValue} index={5}>
                <Typography variant="h6" gutterBottom>Recent Access Log</Typography>
                {patientDetails.accessLog?.length > 0 ? (
                  <List>
                    {patientDetails.accessLog
                      .sort((a, b) => new Date(b.accessedAt) - new Date(a.accessedAt))
                      .slice(0, 10)
                      .map((access, index) => (
                        <React.Fragment key={index}>
                          <ListItem>
                            <ListItemText
                              primary={`${access.accessType} - ${formatDate(access.accessedAt)}`}
                              secondary={
                                <>
                                  <Typography variant="body2">
                                    Accessed by: {access.accessedBy}
                                  </Typography>
                                  <Typography variant="body2">
                                    Section: {access.section}
                                  </Typography>
                                  <Typography variant="body2">
                                    IP: {access.ipAddress}
                                  </Typography>
                                </>
                              }
                            />
                          </ListItem>
                          {index < Math.min(patientDetails.accessLog.length, 10) - 1 && <Divider />}
                        </React.Fragment>
                      ))}
                  </List>
                ) : (
                  <Typography color="text.secondary">No access history</Typography>
                )}
              </TabPanel>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}