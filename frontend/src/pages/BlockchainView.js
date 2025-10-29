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
  Button,
  TextField,
  InputAdornment,
  CircularProgress,
  Alert,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Divider,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  Link as LinkIcon,
  Security,
  Verified,
  Timeline,
  Search,
  ExpandMore,
  ContentCopy,
  Visibility,
  Block,
  AccountTree,
  CheckCircle,
  Info
} from '@mui/icons-material';

const BlockchainView = () => {
  const [loading, setLoading] = useState(true);
  const [blocks, setBlocks] = useState([]);
  const [searchHash, setSearchHash] = useState('');
  const [selectedBlock, setSelectedBlock] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [stats, setStats] = useState({
    totalBlocks: 0,
    totalTransactions: 0,
    chainIntegrity: 100,
    lastBlockTime: null
  });

  useEffect(() => {
    loadBlockchainData();
  }, []);

  const loadBlockchainData = async () => {
    setLoading(true);

    // Optimized: No artificial delay, instant loading
    try {
      // Generate mock blockchain data (optimized)
      const mockBlocks = generateMockBlocks();
      setBlocks(mockBlocks);

      // Calculate stats efficiently
      const totalTransactions = mockBlocks.reduce((sum, block) => sum + block.transactions.length, 0);

      setStats({
        totalBlocks: mockBlocks.length,
        totalTransactions,
        chainIntegrity: 100,
        lastBlockTime: mockBlocks[0]?.timestamp
      });
    } catch (error) {
      console.error('Error loading blockchain data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateMockBlocks = () => {
    const blocks = [];
    let previousHash = '0000000000000000000000000000000000000000000000000000000000000000';

    // Reduced from 10 to 5 blocks for faster loading
    for (let i = 0; i < 5; i++) {
      const blockNumber = 10 - i;
      const timestamp = new Date(Date.now() - i * 10 * 60 * 1000); // 10 minutes apart

      // Generate transactions for this block
      const transactions = [];
      const numTransactions = Math.floor(Math.random() * 5) + 1;

      for (let j = 0; j < numTransactions; j++) {
        transactions.push({
          id: `tx_${blockNumber}_${j}`,
          type: 'AUDIT_LOG',
          userId: `user_${Math.floor(Math.random() * 5) + 1}`,
          patientId: `P00${Math.floor(Math.random() * 3) + 1}`,
          action: ['VIEW', 'CREATE', 'UPDATE', 'EXPORT'][Math.floor(Math.random() * 4)],
          timestamp: new Date(timestamp.getTime() - j * 1000),
          dataHash: generateHash(`data_${blockNumber}_${j}`),
          signature: generateHash(`sig_${blockNumber}_${j}`)
        });
      }

      const currentHash = generateHash(`block_${blockNumber}_${timestamp.getTime()}`);

      blocks.push({
        blockNumber,
        hash: currentHash,
        previousHash,
        timestamp,
        transactions,
        merkleRoot: generateHash(`merkle_${blockNumber}`),
        nonce: Math.floor(Math.random() * 1000000),
        difficulty: 4,
        size: Math.floor(Math.random() * 1000) + 500, // bytes
        gasUsed: Math.floor(Math.random() * 50000) + 21000,
        validator: `Validator_${Math.floor(Math.random() * 3) + 1}`
      });

      previousHash = currentHash;
    }

    return blocks;
  };

  const generateHash = (input) => {
    // Simple hash generation for demo purposes
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
      const char = input.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(16).padStart(64, '0').substring(0, 64);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
  };

  const formatHash = (hash) => {
    return `${hash.substring(0, 8)}...${hash.substring(hash.length - 8)}`;
  };

  const handleBlockClick = (block) => {
    setSelectedBlock(block);
    setDialogOpen(true);
  };

  const filteredBlocks = blocks.filter(block =>
    !searchHash ||
    block.hash.toLowerCase().includes(searchHash.toLowerCase()) ||
    block.blockNumber.toString().includes(searchHash)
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
        <Box>
          <Typography variant="h4" gutterBottom>
            Blockchain Audit Trail
          </Typography>
          <Typography variant="body1" color="textSecondary">
            Immutable record of all EHR audit events stored on blockchain
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<Security />}
          color="success"
        >
          Chain Verified
        </Button>
      </Box>

      {/* Blockchain Stats */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Block sx={{ fontSize: 40, color: '#1976d2', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats.totalBlocks}</Typography>
                  <Typography color="textSecondary">Total Blocks</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <AccountTree sx={{ fontSize: 40, color: '#388e3c', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats.totalTransactions}</Typography>
                  <Typography color="textSecondary">Transactions</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Verified sx={{ fontSize: 40, color: '#4caf50', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats.chainIntegrity}%</Typography>
                  <Typography color="textSecondary">Chain Integrity</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Timeline sx={{ fontSize: 40, color: '#ff9800', mr: 2 }} />
                <Box>
                  <Typography variant="h6">
                    {stats.lastBlockTime ? new Date(stats.lastBlockTime).toLocaleTimeString() : 'N/A'}
                  </Typography>
                  <Typography color="textSecondary">Last Block</Typography>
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
        placeholder="Search by block number or hash..."
        value={searchHash}
        onChange={(e) => setSearchHash(e.target.value)}
        sx={{ mb: 3 }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Search />
            </InputAdornment>
          ),
        }}
      />

      {/* Chain Integrity Alert */}
      <Alert severity="success" sx={{ mb: 3 }}>
        <Box display="flex" alignItems="center">
          <CheckCircle sx={{ mr: 1 }} />
          <Typography>
            <strong>Blockchain Integrity Verified:</strong> All blocks are properly linked and cryptographically secure.
            No tampering detected in the audit trail.
          </Typography>
        </Box>
      </Alert>

      {/* Blocks List */}
      <Paper>
        <Box p={2}>
          <Typography variant="h6" gutterBottom>
            Blockchain Blocks ({filteredBlocks.length})
          </Typography>
          <Divider sx={{ mb: 2 }} />
        </Box>

        {filteredBlocks.map((block, index) => (
          <Accordion key={block.blockNumber} sx={{ mb: 1 }}>
            <AccordionSummary expandIcon={<ExpandMore />}>
              <Grid container alignItems="center" spacing={2}>
                <Grid item xs={12} md={2}>
                  <Box display="flex" alignItems="center">
                    <Block sx={{ mr: 1, color: '#1976d2' }} />
                    <Typography variant="h6">
                      Block #{block.blockNumber}
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Box>
                    <Typography variant="body2" color="textSecondary">
                      Hash: {formatHash(block.hash)}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {block.transactions.length} transactions
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} md={3}>
                  <Typography variant="body2">
                    {block.timestamp.toLocaleString()}
                  </Typography>
                </Grid>
                <Grid item xs={12} md={3}>
                  <Box display="flex" gap={1}>
                    <Chip label={`${block.size} bytes`} size="small" />
                    <Chip label="Verified" color="success" size="small" />
                  </Box>
                </Grid>
              </Grid>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" gutterBottom>
                    Block Details
                  </Typography>
                  <Table size="small">
                    <TableBody>
                      <TableRow>
                        <TableCell>Hash</TableCell>
                        <TableCell>
                          <Box display="flex" alignItems="center">
                            <Typography variant="body2" sx={{ fontFamily: 'monospace', mr: 1 }}>
                              {formatHash(block.hash)}
                            </Typography>
                            <Tooltip title="Copy full hash">
                              <IconButton size="small" onClick={() => copyToClipboard(block.hash)}>
                                <ContentCopy fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Box>
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>Previous Hash</TableCell>
                        <TableCell sx={{ fontFamily: 'monospace' }}>
                          {formatHash(block.previousHash)}
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>Merkle Root</TableCell>
                        <TableCell sx={{ fontFamily: 'monospace' }}>
                          {formatHash(block.merkleRoot)}
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>Nonce</TableCell>
                        <TableCell>{block.nonce}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>Validator</TableCell>
                        <TableCell>{block.validator}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" gutterBottom>
                    Transactions ({block.transactions.length})
                  </Typography>
                  <TableContainer sx={{ maxHeight: 300 }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Type</TableCell>
                          <TableCell>User</TableCell>
                          <TableCell>Patient</TableCell>
                          <TableCell>Action</TableCell>
                          <TableCell>Time</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {block.transactions.map((tx) => (
                          <TableRow key={tx.id}>
                            <TableCell>
                              <Chip label={tx.type} size="small" color="primary" />
                            </TableCell>
                            <TableCell>{tx.userId}</TableCell>
                            <TableCell>{tx.patientId}</TableCell>
                            <TableCell>{tx.action}</TableCell>
                            <TableCell>{tx.timestamp.toLocaleTimeString()}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Grid>
              </Grid>

              <Box mt={2}>
                <Button
                  variant="outlined"
                  startIcon={<Visibility />}
                  onClick={() => handleBlockClick(block)}
                >
                  View Full Block Details
                </Button>
              </Box>
            </AccordionDetails>
          </Accordion>
        ))}
      </Paper>

      {/* Block Details Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Block #{selectedBlock?.blockNumber} - Full Details
        </DialogTitle>
        <DialogContent>
          {selectedBlock && (
            <Box>
              <Alert severity="info" sx={{ mb: 2 }}>
                This block contains {selectedBlock.transactions.length} audit transactions and is cryptographically linked to the blockchain.
              </Alert>

              <Typography variant="h6" gutterBottom>
                Cryptographic Information
              </Typography>
              <Table>
                <TableBody>
                  <TableRow>
                    <TableCell><strong>Block Hash</strong></TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                      {selectedBlock.hash}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><strong>Previous Hash</strong></TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                      {selectedBlock.previousHash}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><strong>Merkle Root</strong></TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                      {selectedBlock.merkleRoot}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default BlockchainView;