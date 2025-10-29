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
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Divider,
  Alert,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemText,
  ListItemIcon
} from '@mui/material';
import {
  Psychology,
  ExpandMore,
  TrendingUp,
  Visibility,
  Assessment,
  Timeline,
  Info,
  CheckCircle,
  Warning,
  Error
} from '@mui/icons-material';

const ExplainableAI = () => {
  const [loading, setLoading] = useState(true);
  const [selectedModel, setSelectedModel] = useState('anomaly_detector');
  const [selectedPrediction, setSelectedPrediction] = useState('');
  const [modelExplanations, setModelExplanations] = useState({});
  const [featureImportance, setFeatureImportance] = useState([]);
  const [predictions, setPredictions] = useState([]);

  useEffect(() => {
    loadExplanations();
  }, [selectedModel]);

  const loadExplanations = async () => {
    setLoading(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Generate mock explanations based on selected model
    const mockData = generateMockExplanations(selectedModel);
    setModelExplanations(mockData.explanations);
    setFeatureImportance(mockData.features);
    setPredictions(mockData.predictions);
    
    setLoading(false);
  };

  const generateMockExplanations = (modelType) => {
    const baseData = {
      anomaly_detector: {
        explanations: {
          modelType: 'Isolation Forest',
          accuracy: 94.2,
          precision: 89.1,
          recall: 92.3,
          f1Score: 90.7,
          description: 'Detects anomalous user behavior patterns in EHR access logs using unsupervised learning.',
          keyInsights: [
            'Time-based patterns are the strongest indicators of anomalous behavior',
            'Users accessing multiple patient records in short timeframes trigger alerts',
            'After-hours access combined with unusual IP addresses increases anomaly scores',
            'Department-specific access patterns help reduce false positives'
          ]
        },
        features: [
          { name: 'Access Time (Hour)', importance: 0.28, description: 'Hour of day when access occurred' },
          { name: 'Access Frequency', importance: 0.22, description: 'Number of accesses in the last hour' },
          { name: 'Unique Patients', importance: 0.18, description: 'Number of different patients accessed' },
          { name: 'IP Address Novelty', importance: 0.15, description: 'How unusual the IP address is for this user' },
          { name: 'Department Match', importance: 0.12, description: 'Whether access matches user department' },
          { name: 'Session Duration', importance: 0.05, description: 'Length of the access session' }
        ],
        predictions: [
          {
            id: 'pred_1',
            input: 'Dr. Smith accessing 15 patient records at 2:30 AM',
            prediction: 'ANOMALY',
            confidence: 0.89,
            explanation: 'High anomaly score due to unusual access time and high patient count',
            factors: [
              { factor: 'Access Time', impact: 'High', value: '2:30 AM (unusual)' },
              { factor: 'Patient Count', impact: 'High', value: '15 patients (above normal)' },
              { factor: 'User History', impact: 'Medium', value: 'No previous night access' }
            ]
          },
          {
            id: 'pred_2',
            input: 'Nurse Johnson routine patient check at 10:00 AM',
            prediction: 'NORMAL',
            confidence: 0.95,
            explanation: 'Normal access pattern matching typical nursing workflow',
            factors: [
              { factor: 'Access Time', impact: 'Low', value: '10:00 AM (normal shift)' },
              { factor: 'Department', impact: 'Low', value: 'Nursing (matches role)' },
              { factor: 'Patient Count', impact: 'Low', value: '3 patients (typical)' }
            ]
          }
        ]
      },
      risk_classifier: {
        explanations: {
          modelType: 'Random Forest Classifier',
          accuracy: 91.8,
          precision: 87.4,
          recall: 89.2,
          f1Score: 88.3,
          description: 'Classifies the risk level of EHR access events using supervised learning.',
          keyInsights: [
            'User role and department are critical for risk assessment',
            'Data export actions significantly increase risk scores',
            'Bulk access patterns are strong risk indicators',
            'Historical user behavior helps calibrate risk levels'
          ]
        },
        features: [
          { name: 'Action Type', importance: 0.32, description: 'Type of action performed (VIEW, EXPORT, etc.)' },
          { name: 'User Role', importance: 0.25, description: 'Role of the user performing the action' },
          { name: 'Data Sensitivity', importance: 0.20, description: 'Sensitivity level of accessed data' },
          { name: 'Access Pattern', importance: 0.15, description: 'Pattern of access (bulk, sequential, etc.)' },
          { name: 'Time Context', importance: 0.08, description: 'Temporal context of the access' }
        ],
        predictions: [
          {
            id: 'pred_3',
            input: 'Bulk export of 100 patient records by external consultant',
            prediction: 'HIGH_RISK',
            confidence: 0.92,
            explanation: 'High risk due to bulk export by external user',
            factors: [
              { factor: 'Action Type', impact: 'High', value: 'BULK_EXPORT (high risk)' },
              { factor: 'User Role', impact: 'High', value: 'External Consultant (elevated risk)' },
              { factor: 'Volume', impact: 'High', value: '100 records (bulk operation)' }
            ]
          }
        ]
      }
    };

    return baseData[modelType] || baseData.anomaly_detector;
  };

  const getImpactColor = (impact) => {
    switch (impact.toLowerCase()) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const getPredictionColor = (prediction) => {
    switch (prediction) {
      case 'ANOMALY':
      case 'HIGH_RISK': return 'error';
      case 'MEDIUM_RISK': return 'warning';
      case 'NORMAL':
      case 'LOW_RISK': return 'success';
      default: return 'default';
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h4" gutterBottom>
        Explainable AI
      </Typography>
      <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
        Understand how AI models make decisions in the EHR audit system
      </Typography>

      {/* Model Selection */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>AI Model</InputLabel>
              <Select
                value={selectedModel}
                label="AI Model"
                onChange={(e) => setSelectedModel(e.target.value)}
              >
                <MenuItem value="anomaly_detector">Anomaly Detector</MenuItem>
                <MenuItem value="risk_classifier">Risk Classifier</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={8}>
            <Box display="flex" alignItems="center">
              <Psychology sx={{ mr: 1, color: '#1976d2' }} />
              <Typography variant="body2" color="textSecondary">
                {modelExplanations.description}
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Model Performance Metrics */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Assessment sx={{ fontSize: 40, color: '#1976d2', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{modelExplanations.accuracy}%</Typography>
                  <Typography color="textSecondary">Accuracy</Typography>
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
                  <Typography variant="h4">{modelExplanations.precision}%</Typography>
                  <Typography color="textSecondary">Precision</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Visibility sx={{ fontSize: 40, color: '#f57c00', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{modelExplanations.recall}%</Typography>
                  <Typography color="textSecondary">Recall</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Timeline sx={{ fontSize: 40, color: '#7b1fa2', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{modelExplanations.f1Score}%</Typography>
                  <Typography color="textSecondary">F1 Score</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Key Insights */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Key Model Insights
        </Typography>
        <List>
          {modelExplanations.keyInsights?.map((insight, index) => (
            <ListItem key={index}>
              <ListItemIcon>
                <Info color="primary" />
              </ListItemIcon>
              <ListItemText primary={insight} />
            </ListItem>
          ))}
        </List>
      </Paper>

      {/* Feature Importance */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Feature Importance
        </Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
          How much each feature contributes to the model's decisions
        </Typography>
        
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Feature</TableCell>
                <TableCell>Importance</TableCell>
                <TableCell>Description</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {featureImportance.map((feature, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Typography variant="body2" fontWeight="medium">
                      {feature.name}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Box display="flex" alignItems="center">
                      <LinearProgress
                        variant="determinate"
                        value={feature.importance * 100}
                        sx={{ width: 100, mr: 1 }}
                      />
                      <Typography variant="body2">
                        {(feature.importance * 100).toFixed(1)}%
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="textSecondary">
                      {feature.description}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Example Predictions */}
      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" gutterBottom>
          Example Predictions & Explanations
        </Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
          See how the AI model makes specific predictions and why
        </Typography>

        {predictions.map((prediction, index) => (
          <Accordion key={prediction.id} sx={{ mb: 1 }}>
            <AccordionSummary expandIcon={<ExpandMore />}>
              <Box display="flex" alignItems="center" width="100%">
                <Box flexGrow={1}>
                  <Typography variant="body1" fontWeight="medium">
                    {prediction.input}
                  </Typography>
                </Box>
                <Box display="flex" alignItems="center" gap={1}>
                  <Chip
                    label={prediction.prediction}
                    color={getPredictionColor(prediction.prediction)}
                    size="small"
                  />
                  <Typography variant="body2" color="textSecondary">
                    {(prediction.confidence * 100).toFixed(1)}% confidence
                  </Typography>
                </Box>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Alert severity="info" sx={{ mb: 2 }}>
                <Typography variant="body2">
                  <strong>Explanation:</strong> {prediction.explanation}
                </Typography>
              </Alert>
              
              <Typography variant="subtitle2" gutterBottom>
                Contributing Factors:
              </Typography>
              
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Factor</TableCell>
                      <TableCell>Impact</TableCell>
                      <TableCell>Value</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {prediction.factors.map((factor, factorIndex) => (
                      <TableRow key={factorIndex}>
                        <TableCell>{factor.factor}</TableCell>
                        <TableCell>
                          <Chip
                            label={factor.impact}
                            color={getImpactColor(factor.impact)}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>{factor.value}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </AccordionDetails>
          </Accordion>
        ))}
      </Paper>
    </Box>
  );
};

export default ExplainableAI;